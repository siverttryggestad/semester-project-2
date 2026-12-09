import { getProfile } from "./api.js";
import { renderNavbar } from "./components/navbar.js";

const form = document.querySelector("#edit-profile-form");
const fields = document.querySelector("#edit-profile-fields");
const bio = document.querySelector("#edit-bio");
const avatar = document.querySelector("#edit-avatar");
const banner = document.querySelector("#edit-banner");
const status = document.querySelector("#edit-profile-status");
const saveButton = document.querySelector("#save-profile");

async function loadEditProfile() {
  const name = localStorage.getItem("name");
  const accessToken = localStorage.getItem("token");

  if (!name || !accessToken) {
    window.location.replace("./login.html");
    return;
  }

  try {
    const profile = await getProfile(name, accessToken);

    renderNavbar({ isLoggedIn: true, credits: profile.credits });
    status.textContent = "";
    fields.disabled = false;
    saveButton.disabled = false;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const changes = {};
      const bioValue = bio.value.trim();
      const avatarUrl = avatar.value.trim();
      const bannerUrl = banner.value.trim();

      if (bioValue !== (profile.bio ?? "").trim()) {
        changes.bio = bioValue;
      }
      if (avatarUrl && avatarUrl !== profile.avatar?.url) {
        changes.avatar = { url: avatarUrl };
      }
      if (bannerUrl && bannerUrl !== profile.banner?.url) {
        changes.banner = { url: bannerUrl };
      }

      if (Object.keys(changes).length === 0) {
        status.textContent = "No changes to save.";
        return;
      }

      fields.disabled = true;
      saveButton.disabled = true;
      status.textContent = "Saving changes…";

      try {
        await updateProfile(name, accessToken, changes);
        window.location.replace("./profile.html");
      } catch (error) {
        status.textContent = error.message;
        fields.disabled = false;
        saveButton.disabled = false;
      }
    });
  } catch (error) {
    status.textContent = error.message;
  }
}

loadEditProfile();

async function updateProfile(name, accessToken, changes) {
  const apiKey = localStorage.getItem("apiKey");

  if (!apiKey) {
    throw new Error("No API key found. Please log in again.");
  }

  const url = `https://v2.api.noroff.dev/auction/profiles/${encodeURIComponent(name)}`;

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Noroff-API-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(changes),
  });

  if (!response.ok) {
    const result = await response.json().catch(() => null);

    throw new Error(
      result?.errors?.[0]?.message ||
        `Could not save profile (${response.status}).`
    );
  }
}