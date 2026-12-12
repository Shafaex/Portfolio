// Dark mode functionality
const switchThemeButton = document.querySelectorAll('.js-switch-theme-button');
const switchThemeCircle = document.querySelectorAll('.js-switch-theme-circle');

switchThemeButton.forEach((switchButton) => {
    switchButton.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');

        //const newTheme = currentTheme === 'dark' ? 'light' : 'dark';  (ternary operator)
        let newTheme;

        if (currentTheme === 'dark') {
            //newTheme = 'light';
            document.documentElement.setAttribute('data-theme', 'light');
            switchThemeCircle.forEach((circle) => {
                circle.classList.remove('move-right');
            });
        } else {
            //newTheme = 'dark';
            document.documentElement.setAttribute('data-theme', 'dark');
            switchThemeCircle.forEach((circle) => {
                circle.classList.add('move-right');
            });
        }
        //document.documentElement.setAttribute('data-theme', newTheme);
    });
});



// Open and close window
function openWindow (buttonName) {
    closeWindow (buttonName);
    document.getElementById(buttonName).style.display = "block";
}
function closeWindow (buttonName) {
    const infoWindow = document.querySelectorAll('.info-window');
    infoWindow.forEach(wndw => {
        wndw.style.display = "none";
    })
}


// About buttons and information - previous version
/*
function openActiveInfo(buttonName) {
    const infoButton = document.querySelectorAll('.info-button');
    infoButton.forEach(buttons => {
        buttons.classList.remove('selected-button');
    });
    const infoButtonActive = document.querySelector(`.info-button[onclick="openActiveInfo('${buttonName}');"]`);
    infoButtonActive.classList.add('selected-button');


    const infoDetails = document.querySelectorAll('.info-details');
    infoDetails.forEach(details => {
        details.classList.remove('active-details');
    });
    document.getElementById(buttonName).classList.add('active-details');
}*/



// Add clickable link to work section divs
const webdevLink = document.getElementById('webdev-link');
webdevLink.addEventListener('click', function() {
    window.open('https://www.fiverr.com/s/99AaGLe', '_blank');
});
const thumbnailLink = document.getElementById('thumbnail-link');
thumbnailLink.addEventListener('click', function() {
    window.open('https://www.fiverr.com/s/gD2Q12b', '_blank');
});



// Brochure design images animation
const brochureBox = document.querySelectorAll('.brochure-design-box');

brochureBox.forEach(box => {
    box.addEventListener("mouseover", function() {
        brochureBox.forEach(b => b.classList.remove('brochure-design-box-open'));
        box.classList.add('brochure-design-box-open');
    });
})



// Mobile View
const mobileMenuBar = document.querySelector('.js-mobile-menu-bar');
let buttonText = document.querySelector('.mobile-navbar-button');
function mobileNavbarOpen() {
    mobileMenuBar.style.transform = "translateX(-100%)";
    mobileMenuBar.style.transition = "all 0.5s ease";
}
function mobileNavbarClose() {
    mobileMenuBar.style.transform = "translateX(100%)";
    mobileMenuBar.style.transition = "all 0.5s ease";
}

const mobileMenuOpenButton = document.querySelector('.mobile-menu-open-button');
if (mobileMenuBar.style.transform = "translateX(0)") {
    mobileMenuOpenButton.display = 'none';
}