import { createApiKey, loginUser } from "./api.js";

const form = document.querySelector("#login-form");
const status = document.querySelector("#login-status");
const button = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const fields = new FormData(form);
  const email = fields.get("email").trim();
  const password = fields.get("password");

  if (!email.toLowerCase().endsWith("@stud.noroff.no")) {
    status.textContent = "Enter your @stud.noroff.no email address.";
    return;
  }

  button.disabled = true;
  status.textContent = "Logging in…";

  try {
    const user = await loginUser(email, password);
    const apiKey =
      localStorage.getItem("apiKey") || await createApiKey(user.accessToken);

    localStorage.setItem("apiKey", apiKey);
    localStorage.setItem("token", user.accessToken);
    localStorage.setItem("name", user.name);
    window.location.assign("./index.html");
  } catch (error) {
    status.textContent = error.message;
    button.disabled = false;
  }
});