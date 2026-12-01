document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function escapeHtml(value) {
    const element = document.createElement("span");
    element.textContent = value;
    return element.innerHTML;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch(`/activities?cacheBust=${Date.now()}`, {
        cache: "no-store",
      });
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${escapeHtml(name)}</h4>
          <p>${escapeHtml(details.description)}</p>
          <p><strong>Schedule:</strong> ${escapeHtml(details.schedule)}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants">
            <h5>Participants</h5>
            <ul></ul>
          </div>
        `;

        activitiesList.appendChild(activityCard);

        renderParticipants(activityCard, name, details.participants, details.max_participants);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  function renderParticipants(activityCard, activityName, participants, maxParticipants) {
    const participantList = activityCard.querySelector(".participants ul");
    participantList.replaceChildren();

    if (participants.length === 0) {
      const emptyItem = document.createElement("li");
      emptyItem.className = "empty-participants";
      emptyItem.textContent = "No participants yet";
      participantList.appendChild(emptyItem);
    } else {
      participants.forEach((email) => {
        const participantItem = document.createElement("li");
        participantItem.className = "participant-row";

        const participantEmail = document.createElement("span");
        participantEmail.textContent = email;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-participant";
        deleteButton.textContent = "🗑";
        deleteButton.title = `Unregister ${email}`;
        deleteButton.setAttribute("aria-label", `Unregister ${email}`);
        deleteButton.addEventListener("click", async () => {
          await unregisterParticipant(activityName, email);
        });

        participantItem.append(participantEmail, deleteButton);
        participantList.appendChild(participantItem);
      });
    }

    const availability = Array.from(activityCard.querySelectorAll("p"))
      .find((paragraph) => paragraph.textContent.startsWith("Availability:"));
    if (availability) {
      const spotsLeft = maxParticipants - participants.length;
      availability.innerHTML = `<strong>Availability:</strong> ${spotsLeft} spots left`;
    }
  }

  async function unregisterParticipant(activity, email) {
    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "Failed to unregister participant";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");
      setTimeout(() => messageDiv.classList.add("hidden"), 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister participant.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering participant:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        const activityCard = Array.from(document.querySelectorAll(".activity-card"))
          .find((card) => card.querySelector("h4")?.textContent === activity);
        if (activityCard && result.participants) {
          renderParticipants(
            activityCard,
            activity,
            result.participants,
            result.max_participants
          );
        }
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
