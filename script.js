
const popup = document.getElementById("welcome-popup");

const readingButton = document.getElementById("happy-reading");

const closeButton = document.querySelector(".close-welcome");

// Automatically update copyright year

document.getElementById("year").textContent =
    new Date().getFullYear();

// Display welcome popup

popup.showModal();

document.body.style.overflow = "hidden";

// Close popup

readingButton.addEventListener("click", function () {
    popup.close();
});

closeButton.addEventListener("click", function () {
    popup.close();
});

// Restore scrolling after closing

popup.addEventListener("close", function () {
    document.body.style.overflow = "";
});
