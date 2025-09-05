// Global variables
let currentUser = null
let html5QrCode = null

// Import Html5Qrcode library
const Html5Qrcode = window.Html5Qrcode

// API Base URL
const API_BASE = "http://localhost:5000"

// Utility Functions
function showMessage(message, type = "info") {
  const messageDiv = document.getElementById("message")
  messageDiv.textContent = message
  messageDiv.className = `message ${type}`
  messageDiv.style.display = "block"

  // Auto hide after 5 seconds
  setTimeout(() => {
    messageDiv.style.display = "none"
  }, 5000)
}

function clearMessage() {
  const messageDiv = document.getElementById("message")
  messageDiv.style.display = "none"
}

// Authentication Functions
function showLoginForm() {
  document.getElementById("loginForm").classList.add("active")
  document.getElementById("registerForm").classList.remove("active")
  clearMessage()
}

function showRegisterForm() {
  document.getElementById("registerForm").classList.add("active")
  document.getElementById("loginForm").classList.remove("active")
  clearMessage()
}

// Login Form Handler
document.addEventListener("DOMContentLoaded", () => {
  // Check if we're on the login page
  const loginForm = document.getElementById("login")
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault()

      const email = document.getElementById("loginEmail").value
      const password = document.getElementById("loginPassword").value

      try {
        const response = await fetch(`${API_BASE}/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        })

        const data = await response.json()

        if (response.ok) {
          // Store user data
          currentUser = data
          localStorage.setItem("currentUser", JSON.stringify(data))

          // Redirect based on role
          if (data.role === "teacher") {
            window.location.href = "teacher_dashboard.html"
          } else if (data.role === "student") {
            window.location.href = "student_dashboard.html"
          }
        } else {
          showMessage(data.message || "Login failed", "error")
        }
      } catch (error) {
        showMessage("Network error. Please try again.", "error")
        console.error("Login error:", error)
      }
    })
  }

  // Registration Form Handler
  const registerForm = document.getElementById("register")
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault()

      const name = document.getElementById("registerName").value
      const email = document.getElementById("registerEmail").value
      const password = document.getElementById("registerPassword").value

      try {
        const response = await fetch(`${API_BASE}/register_teacher`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, email, password }),
        })

        const data = await response.json()

        if (response.ok) {
          showMessage("Registration successful! Please login.", "success")
          showLoginForm()
          registerForm.reset()
        } else {
          showMessage(data.message || "Registration failed", "error")
        }
      } catch (error) {
        showMessage("Network error. Please try again.", "error")
        console.error("Registration error:", error)
      }
    })
  }

  // Load user data if on dashboard pages
  const storedUser = localStorage.getItem("currentUser")
  if (storedUser) {
    currentUser = JSON.parse(storedUser)

    // Initialize dashboard based on current page
    if (window.location.pathname.includes("teacher_dashboard.html")) {
      initializeTeacherDashboard()
    } else if (window.location.pathname.includes("student_dashboard.html")) {
      initializeStudentDashboard()
    }
  } else if (window.location.pathname.includes("dashboard")) {
    // Redirect to login if no user data
    window.location.href = "index.html"
  }
})

// Teacher Dashboard Functions
function initializeTeacherDashboard() {
  if (!currentUser || currentUser.role !== "teacher") {
    window.location.href = "index.html"
    return
  }

  // Add Student Form Handler
  const addStudentForm = document.getElementById("addStudentForm")
  if (addStudentForm) {
    addStudentForm.addEventListener("submit", async (e) => {
      e.preventDefault()

      const studentData = {
        teacher_id: currentUser.user_id,
        name: document.getElementById("studentName").value,
        email: document.getElementById("studentEmail").value,
        class: document.getElementById("studentClass").value,
        section: document.getElementById("studentSection").value,
        roll_no: document.getElementById("studentRoll").value,
      }

      try {
        const response = await fetch(`${API_BASE}/add_student`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(studentData),
        })

        const data = await response.json()

        if (response.ok) {
          showMessage("Student added successfully!", "success")
          addStudentForm.reset()
          loadStudents() // Refresh students list
        } else {
          showMessage(data.message || "Failed to add student", "error")
        }
      } catch (error) {
        showMessage("Network error. Please try again.", "error")
        console.error("Add student error:", error)
      }
    })
  }

  // Upload Excel Form Handler
  const uploadExcelForm = document.getElementById("uploadExcelForm")
  if (uploadExcelForm) {
    uploadExcelForm.addEventListener("submit", async (e) => {
      e.preventDefault()

      const fileInput = document.getElementById("excelFile")
      const file = fileInput.files[0]

      if (!file) {
        showMessage("Please select a file", "error")
        return
      }

      const formData = new FormData()
      formData.append("file", file)
      formData.append("teacher_id", currentUser.user_id)

      try {
        const response = await fetch(`${API_BASE}/add_students_excel`, {
          method: "POST",
          body: formData,
        })

        const data = await response.json()

        if (response.ok) {
          showMessage("Students uploaded successfully!", "success")
          uploadExcelForm.reset()
          loadStudents() // Refresh students list
        } else {
          showMessage(data.message || "Failed to upload students", "error")
        }
      } catch (error) {
        showMessage("Network error. Please try again.", "error")
        console.error("Upload excel error:", error)
      }
    })
  }

  // Load students on page load
  loadStudents()
}

// Load Students Function
async function loadStudents() {
  // Note: The backend doesn't have a get students endpoint, so we'll show a placeholder
  // In a real implementation, you'd need to add this endpoint to your Flask backend
  const studentsList = document.getElementById("studentsList")
  if (studentsList) {
    studentsList.innerHTML = `
            <div class="student-card">
                <h3>Students List</h3>
                <p>To display students, you need to add a GET /students endpoint to your Flask backend that returns students for the current teacher.</p>
                <p>For now, you can use the "Get Weekly Report" section with known student IDs.</p>
            </div>
        `
  }
}

// QR Scanner Functions
function startQRScanner() {
  const qrReaderDiv = document.getElementById("qr-reader")
  const startBtn = document.getElementById("startScanBtn")
  const stopBtn = document.getElementById("stopScanBtn")
  const resultsDiv = document.getElementById("qr-reader-results")

  if (!qrReaderDiv) return

  html5QrCode = new Html5Qrcode("qr-reader")

  const config = { fps: 10, qrbox: { width: 250, height: 250 } }

  html5QrCode
    .start(
      { facingMode: "environment" }, // Use back camera
      config,
      (decodedText, decodedResult) => {
        // Handle successful scan
        console.log(`QR Code detected: ${decodedText}`)
        resultsDiv.innerHTML = `<p><strong>Scanned:</strong> ${decodedText}</p>`

        // Try to extract student ID from QR code and mark attendance
        markAttendanceFromQR(decodedText)
      },
      (errorMessage) => {
        // Handle scan errors (can be ignored for continuous scanning)
      },
    )
    .then(() => {
      startBtn.style.display = "none"
      stopBtn.style.display = "inline-block"
      resultsDiv.innerHTML = "<p>Scanner started. Point camera at QR code...</p>"
    })
    .catch((err) => {
      console.error("Error starting QR scanner:", err)
      showMessage("Failed to start camera. Please check permissions.", "error")
    })
}

function stopQRScanner() {
  if (html5QrCode) {
    html5QrCode
      .stop()
      .then(() => {
        const startBtn = document.getElementById("startScanBtn")
        const stopBtn = document.getElementById("stopScanBtn")
        const resultsDiv = document.getElementById("qr-reader-results")

        startBtn.style.display = "inline-block"
        stopBtn.style.display = "none"
        resultsDiv.innerHTML = "<p>Scanner stopped.</p>"
      })
      .catch((err) => {
        console.error("Error stopping QR scanner:", err)
      })
  }
}

// Mark Attendance from QR Code
async function markAttendanceFromQR(qrData) {
  // Assume QR code contains student ID
  const studentId = qrData.trim()
  const today = new Date().toISOString().split("T")[0] // YYYY-MM-DD format

  try {
    const response = await fetch(`${API_BASE}/mark_attendance`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        student_id: studentId,
        date: today,
      }),
    })

    const data = await response.json()

    if (response.ok) {
      showMessage(`Attendance marked for student ID: ${studentId}`, "success")
    } else {
      showMessage(data.message || "Failed to mark attendance", "error")
    }
  } catch (error) {
    showMessage("Network error while marking attendance", "error")
    console.error("Mark attendance error:", error)
  }
}

// Get Weekly Report Function
async function getWeeklyReport() {
  const studentId = document.getElementById("reportStudentId").value.trim()

  if (!studentId) {
    showMessage("Please enter a student ID", "error")
    return
  }

  try {
    const response = await fetch(`${API_BASE}/weekly_report/${studentId}`)
    const data = await response.json()

    const resultsDiv = document.getElementById("weeklyReportResults")

    if (response.ok) {
      // Display the weekly report
      let reportHtml = `
                <div class="report-container">
                    <h3>Weekly Report for Student ID: ${studentId}</h3>
            `

      if (data.attendance && data.attendance.length > 0) {
        data.attendance.forEach((record) => {
          reportHtml += `
                        <div class="report-item attendance-present">
                            <span>Date: ${record.date}</span>
                            <span>Status: Present</span>
                        </div>
                    `
        })
      } else {
        reportHtml += "<p>No attendance records found for this student.</p>"
      }

      reportHtml += "</div>"
      resultsDiv.innerHTML = reportHtml
    } else {
      resultsDiv.innerHTML = `<p class="error">Error: ${data.message || "Failed to fetch report"}</p>`
    }
  } catch (error) {
    document.getElementById("weeklyReportResults").innerHTML =
      '<p class="error">Network error while fetching report</p>'
    console.error("Weekly report error:", error)
  }
}

// Student Dashboard Functions
function initializeStudentDashboard() {
  if (!currentUser || currentUser.role !== "student") {
    window.location.href = "index.html"
    return
  }

  // Generate student QR code on load
  generateStudentQR()

  // Load student's attendance record
  getStudentWeeklyReport()
}

// Generate Student QR Code
async function generateStudentQR() {
  const qrContainer = document.getElementById("studentQRCode")

  if (!qrContainer || !currentUser) return

  qrContainer.innerHTML = '<div class="loading"></div><p>Generating QR Code...</p>'

  try {
    const response = await fetch(`${API_BASE}/generate_qr/${currentUser.user_id}`)

    if (response.ok) {
      // Assuming the backend returns the QR code image path or base64
      const data = await response.json()

      if (data.qr_code_path) {
        qrContainer.innerHTML = `
                    <img src="${API_BASE}${data.qr_code_path}" alt="Student QR Code" />
                    <p>Your Student ID: ${currentUser.user_id}</p>
                `
      } else {
        // If backend returns base64 or different format, adjust accordingly
        qrContainer.innerHTML = `
                    <div style="padding: 20px; border: 2px dashed #ccc; border-radius: 8px;">
                        <p>QR Code: ${currentUser.user_id}</p>
                        <p><small>Show this to your teacher for attendance</small></p>
                    </div>
                `
      }
    } else {
      qrContainer.innerHTML = "<p>Failed to generate QR code</p>"
    }
  } catch (error) {
    qrContainer.innerHTML = "<p>Error generating QR code</p>"
    console.error("QR generation error:", error)
  }
}

// Get Student Weekly Report
async function getStudentWeeklyReport() {
  const recordContainer = document.getElementById("studentAttendanceRecord")

  if (!recordContainer || !currentUser) return

  recordContainer.innerHTML = '<div class="loading"></div><p>Loading attendance record...</p>'

  try {
    const response = await fetch(`${API_BASE}/weekly_report/${currentUser.user_id}`)
    const data = await response.json()

    if (response.ok) {
      let recordHtml = '<div class="report-container"><h3>Your Weekly Attendance</h3>'

      if (data.attendance && data.attendance.length > 0) {
        data.attendance.forEach((record) => {
          recordHtml += `
                        <div class="report-item attendance-present">
                            <span>Date: ${record.date}</span>
                            <span>Status: Present</span>
                        </div>
                    `
        })
      } else {
        recordHtml += "<p>No attendance records found.</p>"
      }

      recordHtml += "</div>"
      recordContainer.innerHTML = recordHtml
    } else {
      recordContainer.innerHTML = `<p class="error">Error: ${data.message || "Failed to fetch attendance record"}</p>`
    }
  } catch (error) {
    recordContainer.innerHTML = '<p class="error">Network error while fetching attendance record</p>'
    console.error("Student report error:", error)
  }
}

// Logout Function
function logout() {
  localStorage.removeItem("currentUser")
  currentUser = null
  window.location.href = "index.html"
}

// Generate QR for specific student (teacher function)
async function generateQRForStudent(studentId) {
  try {
    const response = await fetch(`${API_BASE}/generate_qr/${studentId}`)

    if (response.ok) {
      const data = await response.json()
      showMessage(`QR code generated for student ${studentId}`, "success")
      // You could open the QR code in a new window or display it in a modal
      if (data.qr_code_path) {
        window.open(`${API_BASE}${data.qr_code_path}`, "_blank")
      }
    } else {
      showMessage("Failed to generate QR code", "error")
    }
  } catch (error) {
    showMessage("Network error while generating QR code", "error")
    console.error("QR generation error:", error)
  }
}
