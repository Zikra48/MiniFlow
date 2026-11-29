
const form = document.getElementById("contactForm");
const submitBtn = document.getElementById("submitBtn");
const btnText = document.getElementById("btnText");
const formStatus = document.getElementById("formStatus");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        message: document.getElementById("message").value.trim()
    };

    submitBtn.disabled = true;
    btnText.textContent = "Sending...";
    formStatus.textContent = "";

    try {
        const response = await fetch("/api/feedback", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(formData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Something went wrong.");
        }

        formStatus.textContent = "✓ Message submitted successfully!";
        formStatus.style.color = "#70e0a0";
        form.reset();

    } catch (error) {
        formStatus.textContent = error.message || "Unable to submit message.";
        formStatus.style.color = "#ff8585";
    } finally {
        submitBtn.disabled = false;
        btnText.textContent = "Send Message";
    }
});
