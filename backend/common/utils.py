def media_path(instance, filename):
    return f"media/{instance.alias}/{filename}"

def profile_image_upload_path(instance, filename):
    return f"profile_images/{instance.id}/{filename}"