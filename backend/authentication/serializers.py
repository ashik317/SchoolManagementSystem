from dj_rest_auth.serializers import LoginSerializer, JWTSerializer
from authentication.models import EmailVerification, Organisation, OrganisationUser
from authentication.utils import send_verification_email
from django.contrib.auth import get_user_model, authenticate
from django.db import transaction
from rest_framework import serializers
from dj_rest_auth.registration.serializers import SocialLoginSerializer
from django.contrib.auth import get_user_model
from allauth.socialaccount.helpers import complete_social_login
from allauth.socialaccount.models import SocialAccount

User = get_user_model()


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = [
            "profile_image",
            "title",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "phone",
            "password",
        ]

    def create(self, validated_data):
        with transaction.atomic():
            password = validated_data.pop("password")

            # Create user
            user = User(**validated_data)
            user.set_password(password)
            user.is_active = False
            user.save()

            # Create default organisation
            organisation = Organisation.objects.create(
                name=f"{user.first_name}'s Organisation",
                primary_mobile=user.phone or "",
            )

            # Add user as OWNER in organisation
            OrganisationUser.objects.create(
                user=user,
                organisation=organisation,
            )

            # Create verification code and send email
            code = EmailVerification.make_code()
            EmailVerification.objects.create(
                user=user,
                code=code,
            )
            send_verification_email(user, code)

            return user


class EmailVerifySerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(max_length=6)

    def validate(self, data):
        try:
            user = User.objects.get(email=data["email"])
        except User.DoesNotExist:
            raise serializers.ValidationError("Invalid email.")

        try:
            verification = user.email_verification
        except EmailVerification.DoesNotExist:
            raise serializers.ValidationError("No verification code found.")

        if verification.is_verified:
            raise serializers.ValidationError("Email already verified.")

        if verification.is_expired():
            raise serializers.ValidationError(
                "Code has expired. Please request a new one."
            )

        if verification.code != data["code"]:
            raise serializers.ValidationError("Invalid code.")

        data["user"] = user
        data["verification"] = verification
        return data

    def save(self):
        user = self.validated_data["user"]
        verification = self.validated_data["verification"]

        verification.is_verified = True
        verification.save()

        user.is_active = True
        user.save()
        return user


class CustomLoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')

        # 1. Look up user by email
        try:
            user_obj = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError("Unable to log in with provided credentials.")

        # 2. Authenticate using email (or user_obj.email)
        user = authenticate(
            request=self.context.get('request'),
            email=user_obj.email,
            password=password
        )

        if not user:
            raise serializers.ValidationError("Unable to log in with provided credentials.")

        if not user.is_active:
            raise serializers.ValidationError("Account is inactive or email is not verified.")

        attrs['user'] = user
        return attrs


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8, required=False)
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "email",
            "password",
            "title",
            "first_name",
            "middle_name",
            "last_name",
            "role",
            "phone",
            "profile_image",
            "current_address",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def get_role(self, obj):
        if obj.is_superuser:
            return "SUPER_ADMIN"
        return (
            obj.organisation_users.first().role
            if obj.organisation_users.exists()
            else None
        )

    def validate(self, attrs):
        if self.instance is None and not attrs.get("password"):
            raise serializers.ValidationError({"password": "This field is required."})
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        if password:
            instance.set_password(password)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class UserProfileSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    is_password_available = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "email",
            "title",
            "first_name",
            "middle_name",
            "last_name",
            "current_address",
            "ni_number",
            "utr_number",
            "role",
            "phone",
            "profile_image",
            "is_active",
            "is_password_available",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["email", "role", "is_active", "created_at", "updated_at"]

    def get_role(self, obj):
        if obj.is_superuser:
            return "SUPER_ADMIN"

        else:
            return (
                obj.organisation_users.first().role
                if obj.organisation_users.exists()
                else None
            )

    def get_is_password_available(self, obj):
        return obj.has_usable_password()


class CustomJWTSerializer(JWTSerializer):
    user = UserSerializer(read_only=True)


class CustomSocialLoginSerializer(SocialLoginSerializer):
    def validate(self, attrs):
        view = self.context["request"].parser_context["view"]
        adapter_class = getattr(view, "adapter_class", None)
        callback_url = getattr(view, "callback_url", None)
        client_class = getattr(view, "client_class", None)

        adapter = adapter_class(self.context["request"])
        app = adapter.get_provider().app

        access_token = attrs.get("access_token")
        code = attrs.get("code")

        if not access_token and code:
            client = client_class(
                self.context["request"],
                app.client_id,
                app.secret,
                adapter.access_token_method,
                adapter.access_token_url,
                callback_url,
                scope_delimiter=adapter.scope_delimiter,
            )
            token_response = client.get_access_token(code)
            access_token = token_response["access_token"]

        social_token = adapter.parse_token({"access_token": access_token})
        social_token.app = app

        # This builds the SocialLogin object WITHOUT touching the DB yet —
        # do not call login.lookup() before complete_social_login(), since
        # complete_social_login() calls it internally and asserts
        # `not sociallogin.is_existing` as its very first line. Calling
        # lookup() ourselves first breaks that assertion for every case.
        login = adapter.complete_login(self.context["request"], app, social_token, response={})
        login.token = social_token

        # Check for a returning social user via a raw query instead of
        # sociallogin.lookup() — this doesn't touch the sociallogin object.
        social_account_exists = SocialAccount.objects.filter(
            provider=login.account.provider,
            uid=login.account.uid,
        ).exists()

        if social_account_exists:
            # Returning social user — let allauth's normal flow handle it.
            complete_social_login(self.context["request"], login)
            attrs["user"] = login.account.user
            return attrs

        # No SocialAccount yet for this Google identity. Check if a User
        # already exists with this email (e.g. registered via
        # email/password) and connect them directly — skip
        # complete_social_login() entirely in this branch.
        email = login.user.email
        existing_user = User.objects.filter(email__iexact=email).first() if email else None

        if existing_user:
            login.connect(self.context["request"], existing_user)
            attrs["user"] = existing_user
            return attrs

        # Brand new user, brand new email — normal allauth signup.
        complete_social_login(self.context["request"], login)
        attrs["user"] = login.account.user
        return attrs