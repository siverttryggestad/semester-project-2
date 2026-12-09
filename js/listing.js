import { getListingById, getProfile } from "./api.js";
import { renderNavbar } from "./components/navbar.js";
import {
  formatCurrentBid,
  formatTimeLeft,
} from "./components/listing-card.js";

renderNavbar();

const username = localStorage.getItem("name");
const token = localStorage.getItem("token");

if (username && token) {
  getProfile(username, token)
    .then(({ credits }) => {
      const balance = document.querySelector("#nav-credits");

      if (balance && Number.isFinite(credits)) {
        balance.textContent = `${credits} credits`;
      }
    })
    .catch((error) => console.error("Could not load credits:", error));}

    function setupBidding(listing) {
  const form = document.querySelector("#bid-form");
  const loginLink = document.querySelector("#bid-login-link");
  const endsAt = new Date(listing.endsAt).getTime();
  const apiKey = localStorage.getItem("apiKey");

  if (!form || !loginLink || !(endsAt > Date.now())) return;

  if (!username || !token || !apiKey) {
    loginLink.hidden = false;
    return;
  }

  if (listing.seller?.name === username) return;

  const amountInput = document.querySelector("#bid-amount");
  const button = document.querySelector("#place-bid-button");
  const status = document.querySelector("#bid-status");

  const highestBid = (listing.bids ?? []).reduce(
    (highest, bid) => Math.max(highest, bid.amount),
    0
  );

  const minimumBid = highestBid + 1;
  amountInput.min = String(minimumBid);
  document.querySelector("#bid-minimum").textContent =
    `Minimum bid: ${minimumBid} credits`;

  form.hidden = false;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;

    if (endsAt <= Date.now()) {
      status.textContent = "This auction has ended.";
      button.disabled = true;
      return;
    }

    button.disabled = true;
    status.textContent = "Placing bid…";

    try {
      const response = await fetch(
        `https://v2.api.noroff.dev/auction/listings/${encodeURIComponent(listing.id)}/bids`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "X-Noroff-API-Key": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ amount: amountInput.valueAsNumber }),
        }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(
          result?.errors?.[0]?.message ||
            `Could not place bid (${response.status}).`
        );
      }

      window.location.reload();
    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
    }
  });
}


async function showListing() {
  const status = document.querySelector("#listing-status");
  const id = new URLSearchParams(window.location.search).get("id");

  if (!id) {
    status.textContent = "Choose an auction from the home page.";
    return;
  }

  try {
    const listing = await getListingById(id);
    setupBidding(listing);
    const editLink = document.querySelector("#edit-listing-link");

if (editLink && token && username && listing.seller?.name === username) {
  editLink.href = `./edit-listing.html?id=${encodeURIComponent(listing.id)}`;
  editLink.hidden = false;
}

    document.title = `${listing.title} | Bidly`;
    document.querySelector("#listing-title").textContent = listing.title;
    document.querySelector("#listing-seller").textContent =
      `Listed by ${listing.seller?.name || "Unknown seller"}`;
    document.querySelector("#listing-description").textContent =
      listing.description?.trim() || "No description provided.";
    document.querySelector("#listing-time").textContent =
      formatTimeLeft(listing.endsAt);
    document.querySelector("#listing-bid").textContent =
      formatCurrentBid(listing.bids);

    const media = listing.media?.[0];
    const image = document.querySelector("#listing-image");
    const placeholder = document.querySelector("#listing-image-placeholder");

    if (media?.url) {
      image.alt = media.alt || listing.title;
      image.addEventListener("load", () => {
        image.hidden = false;
        placeholder.hidden = true;
      }, { once: true });
      image.src = media.url;
    }

    const bids = [...(listing.bids ?? [])].sort((a, b) => b.amount - a.amount);
    const bidHistory = document.querySelector("#bid-history");

    document.querySelector("#bid-count").textContent =
      `${bids.length} ${bids.length === 1 ? "bid" : "bids"}`;
    document.querySelector("#no-bids").hidden = bids.length > 0;

    for (const bid of bids) {
      const row = document.createElement("li");
      row.className = "list-group-item d-flex justify-content-between gap-2 px-0";

      const name = document.createElement("span");
      name.textContent = bid.bidder?.name || "Unknown bidder";

      const amount = document.createElement("strong");
      amount.className = "text-primary";
      amount.textContent = `${bid.amount} credits`;

      row.append(name, amount);
      bidHistory.append(row);
    }

    document.querySelector("#listing-details").hidden = false;
    status.textContent = "";
  } catch (error) {
    console.error(error);
    status.textContent = "Could not load this auction. Please try again later.";
  }
}

showListing();