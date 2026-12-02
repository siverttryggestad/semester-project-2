const API_BASE_URL = "https://v2.api.noroff.dev";

export async function getActiveListings(query = "") {
  const params = new URLSearchParams({
    _active: "true",
    _bids: "true",
  });

  let path = "/auction/listings";

  if (query) {
    path += "/search";
    params.set("q", query);
  }

  const response = await fetch(`${API_BASE_URL}${path}?${params}`);

  if (!response.ok) {
    throw new Error(`Could not load listings (${response.status})`);
  }

  const { data } = await response.json();
  return data;
}

export async function getListingById(id) {
  const response = await fetch(
    `${API_BASE_URL}/auction/listings/${encodeURIComponent(id)}?_seller=true&_bids=true`
  );

  if (!response.ok) {
    throw new Error(`Could not load auction (${response.status})`);
  }

  const { data } = await response.json();
  return data;
}

export async function loginUser(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.data?.accessToken) {
    throw new Error(result?.errors?.[0]?.message || "Could not log in.");
  }

  return result.data;
}

export async function createApiKey(token) {
  const response = await fetch(`${API_BASE_URL}/auth/create-api-key`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: "Bidly" }),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.data?.key) {
    throw new Error(
      result?.errors?.[0]?.message || "Could not create the API key."
    );
  }

  return result.data.key;
}

export async function registerUser({ name, email, password }) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, email, password }),
  });

  if (!response.ok) {
    const result = await response.json().catch(() => null);

    throw new Error(
      result?.errors?.[0]?.message ?? "Could not create your account.",
    );
  }
}

export async function getProfile(name, accessToken) {
  const apiKey = localStorage.getItem("apiKey");

  if (!apiKey) {
    throw new Error("No API key found. Please log in again.");
  }

  const response = await fetch(
    `${API_BASE_URL}/auction/profiles/${encodeURIComponent(name)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-Noroff-API-Key": apiKey,
      },
    }
  );

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.errors?.[0]?.message ||
        `Could not load profile (${response.status}).`
    );
  }

  return result.data;
}