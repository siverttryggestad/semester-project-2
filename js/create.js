import { getProfile } from "./api.js";
import { renderNavbar } from "./components/navbar.js";

const form = document.querySelector("#create-listing-form");
const status = document.querySelector("#create-listing-status");
const submitButton = document.querySelector("#create-listing-button");

function readListing(form) {
  const fields = new FormData(form);
  const title = fields.get("title").trim();
  const deadline = new Date(fields.get("endsAt"));
  const description = fields.get("description").trim();
  const imageUrls = fields.get("media")
    .split(/\r?\n/)
    .map((url) => url.trim())
    .filter(Boolean);

  if (!title) {
    throw new Error("Enter a title.");
  }

  if (!(deadline.getTime() > Date.now())) {
    throw new Error("Choose a deadline in the future.");
  }

  if (imageUrls.some((url) => !/^https?:\/\//i.test(url) || !URL.canParse(url))) {
    throw new Error("Enter one valid image URL per line.");
  }

  return {
    title,
    endsAt: deadline.toISOString(),
    description,
    media: imageUrls.map((url) => ({ url })),
  };
}

async function createListing(listing, accessToken, apiKey) {
  const response = await fetch("https://v2.api.noroff.dev/auction/listings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Noroff-API-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(listing),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.errors?.[0]?.message ||
        `Could not create listing (${response.status}).`
    );
  }

  return result.data;
}

function setupCreatePage() {
  const name = localStorage.getItem("name");
  const accessToken = localStorage.getItem("token");
  const apiKey = localStorage.getItem("apiKey");

  if (!accessToken || !apiKey) {
    window.location.replace("./login.html");
    return;
  }

  renderNavbar();

  if (name) {
    getProfile(name, accessToken)
      .then(({ credits }) => {
        const balance = document.querySelector("#nav-credits");
        if (balance && Number.isFinite(credits)) {
          balance.textContent = `${credits} credits`;
        }
      })
      .catch((error) => console.error("Could not load credits:", error));
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitButton.disabled) return;

    try {
      const listing = readListing(form);

      submitButton.disabled = true;
      status.textContent = "Creating listing…";

      const createdListing = await createListing(listing, accessToken, apiKey);
      window.location.replace(
        `./listing.html?id=${encodeURIComponent(createdListing.id)}`
      );
    } catch (error) {
      status.textContent = error.message;
      submitButton.disabled = false;
    }
  });

  submitButton.disabled = false;
}

setupCreatePage();