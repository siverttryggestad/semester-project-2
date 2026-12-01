import { registerUser } from "./api.js";

const form = document.querySelector("#register-form");
const errorMessage = document.querySelector("#register-error");
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(form);

  errorMessage.textContent = "";
  submitButton.disabled = true;
  submitButton.textContent = "Creating account…";

  try {
    await registerUser({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    });

    window.location.assign("./login.html");
  } catch (error) {
    errorMessage.textContent = error.message;
    submitButton.disabled = false;
    submitButton.textContent = "Register";
  }
});