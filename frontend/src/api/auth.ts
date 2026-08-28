export interface RegisterPayload {
  profile_image: string | null;
  title: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  email: string;
  phone: string;
  password?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  remember_me: boolean;
}

// Ensure base URL matches your API configuration
const API_BASE_URL = "http://127.0.0.1:8000/api/authentication";

/**
 * Helper function to safely parse API responses
 */
async function handleResponse(response: Response) {
  const contentType = response.headers.get("content-type");

  // Check if response is JSON
  if (contentType && contentType.includes("application/json")) {
    const data = await response.json();

    if (!response.ok) {
      // Handle Django Rest Framework non_field_errors array
      if (data.non_field_errors && Array.isArray(data.non_field_errors)) {
        throw new Error(data.non_field_errors.join(" "));
      }

      // Handle standard error detail / message formats
      const errorMessage =
        data.detail ||
        data.message ||
        (typeof data === "object" ? Object.values(data).flat().join(" ") : null) ||
        "An unexpected error occurred.";

      throw new Error(errorMessage);
    }

    return data;
  }

  // If response is HTML or Plain Text (e.g. Django 500/404 Page)
  const textError = await response.text();
  console.error(`Server returned non-JSON response (${response.status}):`, textError);

  throw new Error(
    `Server Error (${response.status}). Please check backend logs or network tab.`
  );
}

export const registerUser = async (data: RegisterPayload) => {
  const response = await fetch(`${API_BASE_URL}/register/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse(response);
};

export const loginUser = async (data: LoginPayload) => {
  const response = await fetch(`${API_BASE_URL}/login/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse(response);
};

export const googleLoginUser = async (accessToken:string) => {
  const response = await fetch(`${API_BASE_URL}/social/google/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({access_token: accessToken}),
  });
  return handleResponse(response);
}


export const verifyEmail = async (email: string, code: string) => {
  const response = await fetch(`${API_BASE_URL}/verify-email/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, code }),
  });

  return handleResponse(response);
};

export const resendVerificationCode = async (email: string) => {
  const response = await fetch(`${API_BASE_URL}/resend-verify/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  return handleResponse(response);
};


export const requestPasswordReset = async (email: string) => {
  const response = await fetch(`${API_BASE_URL}/forgot-password/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return handleResponse(response);
};

export const setForgotPassword = async (
  uidb64: string,
  token: string,
  data: { new_password: string; confirm_password: string }
) => {
  const response = await fetch(`${API_BASE_URL}/set-password/${uidb64}/${token}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
};