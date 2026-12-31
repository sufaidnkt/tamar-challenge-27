/* KMCC Tamar Challenge — Client-side JS */

// Sidebar toggle
const hamburger = document.getElementById('hamburger');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');

if (hamburger) {
  hamburger.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    sidebarOverlay.classList.toggle('open');
  });
}
if (sidebarOverlay) {
  sidebarOverlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('open');
  });
}

// Auto-dismiss alerts
document.querySelectorAll('.alert').forEach(el => {
  setTimeout(() => {
    el.style.transition = 'opacity 0.5s';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 500);
  }, 4000);
});

// Confirm dangerous actions
document.querySelectorAll('[data-confirm]').forEach(btn => {
  btn.addEventListener('click', (e) => {
    if (!confirm(btn.dataset.confirm || 'Are you sure?')) {
      e.preventDefault();
    }
  });
});

// Order modal on public page
const orderModalOverlay = document.getElementById('orderModalOverlay');
const openModalBtn = document.getElementById('openOrderModal');
const closeModalBtn = document.getElementById('closeOrderModal');

if (openModalBtn) {
  openModalBtn.addEventListener('click', () => {
    orderModalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  });
}
if (closeModalBtn) {
  closeModalBtn.addEventListener('click', () => {
    orderModalOverlay.classList.remove('open');
    document.body.style.overflow = '';
  });
}
if (orderModalOverlay) {
  orderModalOverlay.addEventListener('click', (e) => {
    if (e.target === orderModalOverlay) {
      orderModalOverlay.classList.remove('open');
      document.body.style.overflow = '';
    }
  });
}

// Open modal if URL hash is #order-modal
if (window.location.hash === '#order-modal' && openModalBtn) {
  openModalBtn.click();
}

// Box count → total price calculator
const boxCountInput = document.getElementById('boxCount');
const priceDisplay = document.getElementById('totalPriceDisplay');
if (boxCountInput && priceDisplay) {
  const pricePerBox = Number(priceDisplay.dataset.price || 1200);
  const update = () => {
    const count = parseInt(boxCountInput.value) || 0;
    priceDisplay.textContent = '₹' + (count * pricePerBox).toLocaleString('en-IN');
  };
  boxCountInput.addEventListener('input', update);
  update();
}

// Customer photo preview
const photoInput = document.getElementById('customerPhoto');
const photoPreviewImg = document.getElementById('photoPreviewImg');
if (photoInput && photoPreviewImg) {
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if (file) {
      photoPreviewImg.src = URL.createObjectURL(file);
      photoPreviewImg.closest('.photo-preview').style.display = '';
    }
  });
}

// Payment toggle with optimistic UI
document.querySelectorAll('.payment-toggle-form').forEach(form => {
  form.addEventListener('submit', (e) => {
    const btn = form.querySelector('button');
    if (btn) btn.disabled = true;
  });
});
