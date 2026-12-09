import { getProfile } from "./api.js";
import { renderNavbar } from "./components/navbar.js";

const listingsButton = document.querySelector("#show-listings");
const bidsButton = document.querySelector("#show-bids");
const listingsPanel = document.querySelector("#listings-panel");
const bidsPanel = document.querySelector("#bids-panel");

function showProfilePanel(showListings) {
  listingsPanel.hidden = !showListings;
  bidsPanel.hidden = showListings;

  listingsButton.setAttribute("aria-pressed", String(showListings));
  bidsButton.setAttribute("aria-pressed", String(!showListings));

  listingsButton.classList.toggle("text-primary", showListings);
  listingsButton.classList.toggle("text-secondary", !showListings);
  bidsButton.classList.toggle("text-primary", !showListings);
  bidsButton.classList.toggle("text-secondary", showListings);
}

async function showProfile() {
  const name = localStorage.getItem("name");
  const accessToken = localStorage.getItem("token");

  if (!name || !accessToken) {
    window.location.replace("./login.html");
    return;
  }

  const status = document.querySelector("#profile-status");

  try {
    const profile = await getProfile(name, accessToken);

    document.querySelector("#profile-name").textContent = profile.name;
    document.querySelector("#profile-initials").textContent =
      profile.name.charAt(0).toUpperCase();
    document.querySelector("#profile-bio").textContent =
      profile.bio || "No bio added yet.";
    document.querySelector("#profile-credits").textContent = profile.credits;

    renderNavbar({ isLoggedIn: true, credits: profile.credits });
    status.hidden = true;
  } catch (error) {
    status.textContent = error.message;
  }
}

listingsButton.addEventListener("click", () => showProfilePanel(true));
bidsButton.addEventListener("click", () => showProfilePanel(false));

showProfile();