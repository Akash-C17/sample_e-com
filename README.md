# BazaarKart.in — Indian E-Commerce Storefront

[![GitHub Pages Deployment](https://img.shields.io/badge/Deploy-GitHub%20Pages-172337?logo=github)](https://akash-c17.github.io/sample_e-com/)
[![HTML5](https://img.shields.io/badge/HTML5-Semantic-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-Responsive%20Grid-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla%20ES6+-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

## About the Project

**BazaarKart.in** is a fully responsive, zero-dependency Indian e-commerce web application built with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)**. Inspired by modern Indian online retail platforms, it delivers a complete storefront experience featuring Indian Rupee (`₹`) formatting, regional language switching, 6-digit Indian pincode delivery verification, interactive product discovery, persistent cart/wishlist drawers, and a simulated UPI / RuPay / Cash on Delivery checkout flow.

> **Live Demo (GitHub Pages):** `https://akash-c17.github.io/sample_e-com/`

---

## Key Features

### 1. Indian Retail Localization
- **Multi-Currency Formatting**: Defaults to **INR (`₹`)** using `en-IN` number grouping (`₹3,499`), with live conversion across **USD (`$`)** and **AED (`د.إ`)**.
- **Language Switcher**: Dynamic header, announcement bar, and search placeholder localization for **English (IN)**, **हिन्दी (Hindi)**, and **தமிழ் (Tamil)**.
- **6-Digit Pincode Delivery Checker**: Validates Indian pincodes (`^[1-9][0-9]{5}$`), maps regional delivery hubs (Mumbai, New Delhi, Bengaluru, Chennai, Hyderabad, Kolkata, Pune, Jaipur, etc.), and displays delivery timelines & Cash on Delivery (COD) eligibility.

### 2. Catalog & Product Discovery
- **Curated Indian Product Catalog**: 16 products across 7 core categories — *Sarees & Ethnic*, *Khadi & Menswear*, *Silver & Jewellery*, *Mojari & Sneakers*, *Ayurveda & Attar*, *Brass & Chai Gifting*, and *Watches & Smart Tech*.
- **Live Search & Instant Suggestions**: Real-time search bar with dropdown product previews and direct Quick View launch.
- **Filtering & Sorting**: Filter via top mega-menu, horizontal category strip, sidebar category accordion, or quick filter tabs; sort by **Featured**, **Price: Low to High**, **Price: High to Low**, **Highest % Discount**, or **Customer Top Rated**.
- **Product Quick View Modal**: Inspect product descriptions, verified rating counts, MRP savings, size/variant chips, and pincode delivery estimates.

### 3. Cart, Wishlist & Express Checkout
- **Slide-Over Shopping Bag & Wishlist Drawers**: Persisted in `localStorage` with live quantity controls, free-delivery progress bar (`₹499` threshold), and GST-inclusive subtotal breakdown.
- **Promo Code Engine**: Built-in Indian discount vouchers:
  | Coupon Code | Benefit | Condition |
  |---|---|---|
  | `DESI10` | 10% instant discount | Any order value |
  | `UPI200` | Flat `₹200` off | Orders `₹799` & above |
  | `NAMASTE250` | Flat `₹250` off | Orders `₹999` & above |
  | `FESTIVE500` | Flat `₹500` off | Orders `₹2,999` & above |
- **Express Indian Checkout**: Collects delivery address & 10-digit Indian mobile number, supports **UPI (GPay / PhonePe / Paytm)**, **Cards / RuPay**, **NetBanking**, and **Cash on Delivery (COD)**, and records confirmed orders (`#BK-IN-...`) in the **My Orders** history modal.

### 4. Merchandising & Engagement
- **Hero Carousel**: Auto-rotating 3-slide festive & tech banner slider with previous/next controls and dot indicators.
- **Deal of the Day (Maha Bachat)**: Live ticking countdown timer (`Days : Hours : Min : Sec`) with dynamic stock-sold progress bars.
- **Social Proof & Editorial**: Rotating Indian city purchase notifications, customer testimonials switcher, and lifestyle blog cards.

---

## Project Structure

```text
sample_e-com/
├── .github/
│   └── workflows/
│       └── pages.yml             # GitHub Actions workflow for GitHub Pages
├── .gitignore
├── .nojekyll                     # Disables Jekyll processing on GitHub Pages
├── index.html                    # Main storefront markup, drawers & modals
├── README.md
└── assets/
    ├── css/
    │   ├── style.css             # Core responsive layout & component styles
    │   ├── style-prefix.css      # Vendor-prefixed base stylesheet
    │   └── indian-theme.css      # Indian retail palette, drawers, modals & framing
    ├── images/
    │   ├── icons/                # Category & UI SVG icons
    │   ├── logo/                 # Custom BazaarKart.in SVG logo & favicon
    │   ├── products/             # Studio product photography
    │   ├── indian-banner-*.jpg   # Custom Indian festive & tech hero banners
    │   └── blog-*.jpg            # Editorial & promotional imagery
    └── js/
        ├── data.js               # Catalog dataset, currency rates, i18n & pincodes
        └── script.js             # Storefront state, filtering, cart & checkout logic
```

---

## Running Locally

No build tools or package installation required. Serve the root directory over any static HTTP server:

```bash
# Using Python 3
python -m http.server 8000
```

Then open **`http://localhost:8000/`** in your browser.

---

## Deploying on GitHub Pages

1. Ensure the repository is **Public** (required for GitHub Free Pages) at `Settings → General → Danger Zone`.
2. Go to **`Settings → Pages → Build and deployment`**:
   - Select **Source: `GitHub Actions`** (uses `.github/workflows/pages.yml`), **or**
   - Select **Source: `Deploy from a branch`** with Branch **`main`** and Folder **`/ (root)`**.
3. Once deployed, access the live storefront at `https://akash-c17.github.io/sample_e-com/`.

---

## Credits & License

- Initial template structure inspired by `codewithsadee/anon-ecommerce-website`, rebuilt and customized for Indian retail as **BazaarKart.in**.
- Built and maintained by [Akash-C17](https://github.com/Akash-C17).
