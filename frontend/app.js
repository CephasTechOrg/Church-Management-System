// Configuration
const APP_CONFIG = {
    API_BASE_URL: 'http://localhost:8000'
};

let currentEditingId = null;
let allMembers = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function () {
    initializeApp();
});

function initializeApp() {
    // Load members for dashboard and members page
    loadMembers();

    // Set up event listeners
    setupEventListeners();
}

// Set up event listeners
function setupEventListeners() {
    // Form submission
    document.getElementById('memberForm').addEventListener('submit', handleFormSubmit);

    // Cancel edit button
    document.getElementById('cancel-btn').addEventListener('click', cancelEdit);

    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            switchSection(this.getAttribute('data-section'));

            // Update active nav link
            document.querySelectorAll('.nav-link').forEach(item => {
                item.classList.remove('active');
            });
            this.classList.add('active');
        });
    });

    // Search and filter
    document.getElementById('search-input').addEventListener('input', filterMembers);
    document.getElementById('position-filter').addEventListener('change', filterMembers);
    document.getElementById('gender-filter').addEventListener('change', filterMembers);

    // Image preview
    document.getElementById('image_url').addEventListener('input', updateImagePreview);

    // Modal close
    document.querySelector('.close-modal').addEventListener('click', closeModal);
    document.getElementById('memberModal').addEventListener('click', function (e) {
        if (e.target === this) closeModal();
    });

    // Contact form
    document.querySelector('.contact-form').addEventListener('submit', function (e) {
        e.preventDefault();
        showMessage('Thank you for your message! We will get back to you soon.', 'success');
        this.reset();
    });
}

// Switch between sections
function switchSection(sectionId) {
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');

    // If showing members section, ensure members are loaded
    if (sectionId === 'members') {
        loadMembers();
    }

    // If showing home section, update dashboard stats
    if (sectionId === 'dashboard') {
        updateDashboardStats();
    }
}

// Form submission handler
async function handleFormSubmit(e) {
    e.preventDefault();

    const memberData = {
        first_name: document.getElementById('first_name').value,
        last_name: document.getElementById('last_name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        address: document.getElementById('address').value,
        date_of_birth: document.getElementById('date_of_birth').value,
        occupation: document.getElementById('occupation').value,
        gender: document.getElementById('gender').value,
        marital_status: document.getElementById('marital_status').value,
        position: document.getElementById('position').value,
        image_url: document.getElementById('image_url').value
    };

    try {
        if (currentEditingId) {
            await updateMember(currentEditingId, memberData);
            showMessage('Member updated successfully!', 'success');
        } else {
            await createMember(memberData);
            showMessage('Member added successfully!', 'success');
        }

        resetForm();
        loadMembers();
        updateDashboardStats();

        // Switch to members section after adding/updating
        switchSection('members');
        document.querySelectorAll('.nav-link').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector('[data-section="members"]').classList.add('active');
    } catch (error) {
        showMessage('Error saving member: ' + error.message, 'error');
    }
}

// Load members from API
async function loadMembers() {
    try {
        showLoading();
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/members/`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        allMembers = await response.json();
        displayMembers(allMembers);
        updateDashboardStats();
    } catch (error) {
        showMessage('Error loading members: ' + error.message, 'error');
    }
}

// Display members in grid
function displayMembers(members) {
    const membersGrid = document.getElementById('membersGrid');
    const loading = document.getElementById('loading');
    const errorMessage = document.getElementById('error-message');

    if (members.length === 0) {
        loading.innerHTML = 'No members found.';
        membersGrid.innerHTML = '';
        errorMessage.style.display = 'none';
        return;
    }

    loading.style.display = 'none';
    errorMessage.style.display = 'none';

    membersGrid.innerHTML = members.map(member => `
        <div class="member-card">
            <div class="member-header">
                <div class="member-avatar">
                    <img src="${getCorrectImagePath(member.image_url)}" 
                         alt="${member.first_name} ${member.last_name}"
                         onerror="this.src='assets/images/default-avatar.jpg'">
                </div>
                <h3 class="member-name">${member.first_name} ${member.last_name}</h3>
                <div class="member-position">${member.position || 'Member'}</div>
            </div>
            <div class="member-body">
                <div class="member-info">
                    <div class="member-info-item">
                        <i class="fas fa-envelope"></i>
                        <span>${member.email}</span>
                    </div>
                    <div class="member-info-item">
                        <i class="fas fa-phone"></i>
                        <span>${member.phone || 'N/A'}</span>
                    </div>
                    <div class="member-info-item">
                        <i class="fas ${member.gender === 'Female' ? 'fa-female' : 'fa-male'}"></i>
                        <span>${member.gender || 'N/A'}</span>
                    </div>
                    <div class="member-info-item">
                        <i class="fas fa-heart"></i>
                        <span>${member.marital_status || 'N/A'}</span>
                    </div>
                </div>
                <div class="member-actions">
                    <button class="btn btn-info" onclick="viewMemberDetails(${member.id})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                    <button class="btn btn-secondary" onclick="editMember(${member.id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-danger" onclick="deleteMember(${member.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Helper function to get correct image path for file:// protocol
function getCorrectImagePath(imageUrl) {
    if (!imageUrl) return 'assets/images/default-avatar.jpg';

    // If backend returns a path with leading slash (like "/assets/images/cephas.jpg")
    // we need to remove the leading slash for file:// protocol
    if (imageUrl.startsWith('/assets/images/')) {
        return imageUrl.substring(1); // Remove the leading slash
    }

    // If it's already correct (assets/images/cephas.jpg), use it directly
    if (imageUrl.startsWith('assets/images/')) {
        return imageUrl;
    }

    // If it's just a filename, prepend the assets path
    return `assets/images/${imageUrl}`;
}

// Filter members based on search and filters
function filterMembers() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const positionFilter = document.getElementById('position-filter').value;
    const genderFilter = document.getElementById('gender-filter').value;

    const filteredMembers = allMembers.filter(member => {
        const fullName = `${member.first_name} ${member.last_name}`.toLowerCase();
        const matchesSearch = fullName.includes(searchTerm) ||
            (member.position && member.position.toLowerCase().includes(searchTerm));
        const matchesPosition = !positionFilter || member.position === positionFilter;
        const matchesGender = !genderFilter || member.gender === genderFilter;

        return matchesSearch && matchesPosition && matchesGender;
    });

    displayMembers(filteredMembers);
}

// View member details in modal
async function viewMemberDetails(id) {
    try {
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/members/${id}`);

        if (!response.ok) {
            throw new Error('Failed to fetch member details');
        }

        const member = await response.json();

        const modalBody = document.getElementById('modalBody');
        modalBody.innerHTML = `
            <div class="member-detail-grid">
                <div class="member-detail-image">
                    <div class="member-detail-avatar">
                        <img src="${getCorrectImagePath(member.image_url)}" 
                             alt="${member.first_name} ${member.last_name}"
                             onerror="this.src='assets/images/default-avatar.jpg'">
                    </div>
                    <h3>${member.first_name} ${member.last_name}</h3>
                    <p>${member.position || 'Member'}</p>
                </div>
                <div class="member-detail-info">
                    <div class="detail-item">
                        <div class="detail-label">Email</div>
                        <div class="detail-value">${member.email}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Phone</div>
                        <div class="detail-value">${member.phone || 'N/A'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Address</div>
                        <div class="detail-value">${member.address || 'N/A'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Date of Birth</div>
                        <div class="detail-value">${member.date_of_birth || 'N/A'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Occupation</div>
                        <div class="detail-value">${member.occupation || 'N/A'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Gender</div>
                        <div class="detail-value">${member.gender || 'N/A'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Marital Status</div>
                        <div class="detail-value">${member.marital_status || 'N/A'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Position</div>
                        <div class="detail-value">${member.position || 'N/A'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Date Joined</div>
                        <div class="detail-value">${member.created_at ? new Date(member.created_at).toLocaleDateString() : 'N/A'}</div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('memberModal').classList.add('active');
    } catch (error) {
        showMessage('Error loading member details: ' + error.message, 'error');
    }
}

// Close modal
function closeModal() {
    document.getElementById('memberModal').classList.remove('active');
}

// Update dashboard statistics
function updateDashboardStats() {
    const totalMembers = allMembers.length;
    const totalMales = allMembers.filter(m => m.gender === 'Male').length;
    const totalFemales = allMembers.filter(m => m.gender === 'Female').length;
    const totalMarried = allMembers.filter(m => m.marital_status === 'Married').length;

    document.getElementById('total-members').textContent = totalMembers;
    document.getElementById('total-males').textContent = totalMales;
    document.getElementById('total-females').textContent = totalFemales;
    document.getElementById('total-married').textContent = totalMarried;
}

// Update image preview
function updateImagePreview() {
    const imageUrl = document.getElementById('image_url').value;
    const previewContainer = document.getElementById('image-preview');
    const previewImg = document.getElementById('preview-img');

    if (imageUrl) {
        // Use the helper function to get the correct image URL for preview
        previewImg.src = getCorrectImagePath(imageUrl);
        previewContainer.style.display = 'block';

        // Handle image loading errors
        previewImg.onerror = function () {
            previewImg.src = 'assets/images/default-avatar.jpg';
        };
    } else {
        previewContainer.style.display = 'none';
    }
}

// API functions
async function createMember(memberData) {
    const response = await fetch(`${APP_CONFIG.API_BASE_URL}/members/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(memberData)
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create member');
    }

    return await response.json();
}

async function updateMember(id, memberData) {
    const response = await fetch(`${APP_CONFIG.API_BASE_URL}/members/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(memberData)
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to update member');
    }

    return await response.json();
}

async function deleteMember(id) {
    if (!confirm('Are you sure you want to delete this member?')) {
        return;
    }

    try {
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/members/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Failed to delete member');
        }

        showMessage('Member deleted successfully!', 'success');
        loadMembers();
        updateDashboardStats();
    } catch (error) {
        showMessage('Error deleting member: ' + error.message, 'error');
    }
}

async function editMember(id) {
    try {
        const response = await fetch(`${APP_CONFIG.API_BASE_URL}/members/${id}`);

        if (!response.ok) {
            throw new Error('Failed to fetch member details');
        }

        const member = await response.json();

        document.getElementById('first_name').value = member.first_name;
        document.getElementById('last_name').value = member.last_name;
        document.getElementById('email').value = member.email;
        document.getElementById('phone').value = member.phone || '';
        document.getElementById('address').value = member.address || '';
        document.getElementById('date_of_birth').value = member.date_of_birth || '';
        document.getElementById('occupation').value = member.occupation || '';
        document.getElementById('gender').value = member.gender || '';
        document.getElementById('marital_status').value = member.marital_status || '';
        document.getElementById('position').value = member.position || '';

        // Extract just the filename from the image URL for editing
        let imageUrl = member.image_url || '';
        if (imageUrl) {
            // Remove the path prefix to show just the filename in the form
            if (imageUrl.includes('/')) {
                imageUrl = imageUrl.split('/').pop();
            }
        }
        document.getElementById('image_url').value = imageUrl;

        document.getElementById('form-title').textContent = 'Edit Member';
        document.getElementById('submit-btn').innerHTML = '<i class="fas fa-save"></i> Update Member';
        document.getElementById('cancel-btn').classList.remove('hidden');

        currentEditingId = id;

        // Switch to the add member section
        switchSection('add-member');
        document.querySelectorAll('.nav-link').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector('[data-section="add-member"]').classList.add('active');

        // Update image preview
        updateImagePreview();
    } catch (error) {
        showMessage('Error loading member for edit: ' + error.message, 'error');
    }
}

function cancelEdit() {
    resetForm();
}

function resetForm() {
    document.getElementById('memberForm').reset();
    document.getElementById('form-title').textContent = 'Add New Member';
    document.getElementById('submit-btn').innerHTML = '<i class="fas fa-plus-circle"></i> Add Member';
    document.getElementById('cancel-btn').classList.add('hidden');
    document.getElementById('image-preview').style.display = 'none';
    currentEditingId = null;
}

function showMessage(message, type) {
    // Create a temporary message element
    const messageDiv = document.createElement('div');
    messageDiv.textContent = message;
    messageDiv.className = type === 'success' ? 'success-message' : 'error-message';
    messageDiv.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        padding: 15px 20px;
        border-radius: var(--radius);
        color: white;
        z-index: 1200;
        max-width: 300px;
        box-shadow: var(--shadow);
        animation: slideIn 0.3s ease;
    `;

    if (type === 'success') {
        messageDiv.style.backgroundColor = 'var(--success)';
    } else {
        messageDiv.style.backgroundColor = 'var(--danger)';
    }

    document.body.appendChild(messageDiv);

    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

function showLoading() {
    document.getElementById('loading').style.display = 'block';
    document.getElementById('error-message').style.display = 'none';
}