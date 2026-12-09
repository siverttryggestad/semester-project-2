import { getListingById, getProfile } from "./api.js";
import { renderNavbar } from "./components/navbar.js";

const form = document.querySelector("#edit-listing-form");
const fields = document.querySelector("#edit-listing-fields");
const status = document.querySelector("#edit-listing-status");

async function sendListingChange(id, token, apiKey, method, changes) {
  const headers = {
    Authorization: `Bearer ${token}`,
    "X-Noroff-API-Key": apiKey,
  };

  const options = { method, headers };

  if (changes) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(changes);
  }

  const response = await fetch(
    `https://v2.api.noroff.dev/auction/listings/${encodeURIComponent(id)}`,
    options
  );

  if (!response.ok) {
    const result = await response.json().catch(() => null);
    const action = method === "DELETE" ? "delete" : "save";

    throw new Error(
      result?.errors?.[0]?.message ||
        `Could not ${action} listing (${response.status}).`
    );
  }
}

async function setupEditListing() {
  const id = new URLSearchParams(window.location.search).get("id");
  const username = localStorage.getItem("name");
  const token = localStorage.getItem("token");
  const apiKey = localStorage.getItem("apiKey");

  if (!username || !token || !apiKey) {
    window.location.replace("./login.html");
    return;
  }

  renderNavbar();

  getProfile(username, token)
    .then(({ credits }) => {
      const balance = document.querySelector("#nav-credits");

      if (balance && Number.isFinite(credits)) {
        balance.textContent = `${credits} credits`;
      }
    })
    .catch((error) => console.error("Could not load credits:", error));

  if (!id) {
    status.textContent = "Choose a listing to edit.";
    return;
  }

  const listingUrl = `./listing.html?id=${encodeURIComponent(id)}`;
  document.querySelector("#edit-listing-cancel").href = listingUrl;

  try {
    const listing = await getListingById(id);

    if (listing.seller?.name !== username) {
      status.textContent = "You can only edit your own listings.";
      return;
    }

    const titleInput = form.elements.namedItem("title");
    const descriptionInput = form.elements.namedItem("description");
    const mediaInput = form.elements.namedItem("media");

    const originalTitle = listing.title.trim();
    const originalDescription = (listing.description ?? "").trim();
    const originalMedia = listing.media ?? [];
    const originalImageUrls = originalMedia.map((image) => image.url).join("\n");

    titleInput.value = originalTitle;
    descriptionInput.value = originalDescription;
    mediaInput.value = originalImageUrls;

    const deadline = document.querySelector("#edit-listing-deadline");
    deadline.textContent = `Deadline: ${new Date(listing.endsAt).toLocaleString()}`;
    deadline.hidden = false;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (fields.disabled) return;

      const title = titleInput.value.trim();
      const description = descriptionInput.value.trim();
      const imageUrls = mediaInput.value
        .split(/\r?\n/)
        .map((url) => url.trim())
        .filter(Boolean);

      if (!title) {
        status.textContent = "Enter a title.";
        return;
      }

      const changes = {};

      if (title !== originalTitle) {
        changes.title = title;
      }

      if (description !== originalDescription) {
        changes.description = description;
      }

      if (imageUrls.join("\n") !== originalImageUrls) {
        const hasInvalidUrl = imageUrls.some(
          (url) => !/^https?:\/\//i.test(url) || !URL.canParse(url)
        );

        if (hasInvalidUrl) {
          status.textContent = "Enter one valid image URL per line.";
          return;
        }

        changes.media = imageUrls.map(
          (url) => originalMedia.find((image) => image.url === url) ?? { url }
        );
      }

      if (Object.keys(changes).length === 0) {
        status.textContent = "No changes to save.";
        return;
      }

      fields.disabled = true;
      status.textContent = "Saving changes…";

      try {
        await sendListingChange(id, token, apiKey, "PUT", changes);
        window.location.replace(listingUrl);
      } catch (error) {
        status.textContent = error.message;
        fields.disabled = false;
      }
    });

    document.querySelector("#delete-listing").addEventListener("click", async () => {
      if (fields.disabled || !window.confirm("Delete this listing permanently?")) {
        return;
      }

      fields.disabled = true;
      status.textContent = "Deleting listing…";

      try {
        await sendListingChange(id, token, apiKey, "DELETE");
        window.location.replace("./index.html");
      } catch (error) {
        status.textContent = error.message;
        fields.disabled = false;
      }
    });

    fields.disabled = false;
    status.textContent = "";
  } catch (error) {
    status.textContent = error.message;
  }
}

setupEditListing();