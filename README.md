# <img src="apps/NEXT.Tax/public/images/logo-dark.png" width="128" vertical-align="middle">

# System Architecture Overview
  This repository is managed as an [Nx Monorepo](https://21.nx.dev/docs/technologies/angular/introduction), consisting of 4 web applications and 3 local libraries:
  
  ## 🌐 Web Applications (`apps/`)
  - [**NEXT.Retail:**](https://next.nhgorganization.com)
    - **Purpose:** Works as a POS and B2C retail management system, synchronizing data from E-commerce platforms (Shopee, Tiktok Shop, Lazada) and OMNI-channel builders (Haravan, Nhanh.vn).
    - **Key Features:** Real-time stock/order synchronization accross platforms; Inventory management, product conversions and voucher processing (invoices, imports, payments, receipts); Partner/Account modules and visual interactive performance reports; Internalization with [Angular i18n](https://angular.dev/guide/i18n).
  - [**NEXT.WMS:**](https://vas.nhgorganization.com/wms/)
    - **Purpose:** An extensions of **NEXT.Retail** focused on order fulfillment and packing accuracy.
    - **Key Features:** Validates order data and product info to ensure 100% accuracy before carrier handover; Consolidates delivery slips from multiple platforms into a single PDF for printing; Monitors packing staff productivity and visualizes step-by-step fulfillment metrics.
  - [**NEXT.Wholesale:**](https://vas.nhgorganization.com/wholesale/)
    - **Purpose:** A customized ERP system tailored for **Beauty World Cosmetics**.
    - **Key Features:** Inherits all **NEXT.Retail** functions with deeper granular details; Custom multi-step approval process integrated for all voucher types; Real-time push notification via [Firebase Cloud Messaging (FCM)](https://firebase.google.com/docs/cloud-messaging/web/get-started?authuser=0); Automated staff check-in/out via AI-powered cameras; Interactive visual performance reports for operational performance.
  - [**NEXT.Tax:**](https://next.nhgorganization.com/tax/)
    - **Purpose:** Integrates with [ihoadon](https://ihoadon.vn/?lang=vn) to export electronic invoices to the Vietnamese General Department of Taxation.
    - **Key Features:** Links commercial product data with tax-compliant products; Communicates with **ihoadon** tool (USB) via Websocket to process invoice data; Monitors export status and provides a cancellation if needed.
  ## 📦 Local Libraries (`libs/`)
  - **d-mat-kit:**
    - **Decription:**  UI kit built strictly on top of [Angular Material](https://material.angular.dev/).
    - **Status:** This is the improved, modern version intended to replace legacy components. It removes unnecessary dependencies and follows standard Angular practices.
    - **Usage**: Always prefer using components from this library for new features.
  - **d-mat-component:**
    - **Description:** An early-stage collection of components, directives and pipes.
    - **Note:** It wraps several third-party libraries which introduces heavy dependencies.
    - **Advice for Mentee:** Avoid adding new code here. Use it only for maintaining existing features.
  - **shared:**
    - **Description:** System-specific resources tailed for the NEXT ecosystem.
    - **Contents:** Common layouts, Auth Guards, Interceptors, Styles and Business Models that are unique for these 4 applications.

  > 💡 "I am gradually migrating from d-mat-component to d-mat-kit. If you find a component in d-mat-component that is too complex or redundant, consider refactoring it into d-mat-kit using only Angular Material."


# 📚 Key Libraries and Purpose

**1. Core Framework & PWA**
  - **@angular/fire:** Official Firebase integration for Angular.
  - **@angular/service-workder & @angular/pwa:** Transforms web apps into Mobile PWA for native-like experience.
  - **@angular/localize:** Handles Internationalization (i18n) for **NEXT.Retail**.
    
**2. UI components**
  - **[@danielmoncada/angular-datetime-picker](https://www.npmjs.com/package/@danielmoncada/angular-datetime-picker):** Extends Material UI with integrated Time-picker support.
  - **[ngx-markdown](https://www.npmjs.com/package/ngx-markdown):** Renders markdown content for **d-mat-kit** notification components.
  - **[echarts](https://echarts.apache.org/en/index.html):** Core engine for all visual analytics and performance charts.
  - **[libphonenumber-js](https://www.npmjs.com/package/libphonenumber-js):** Validates and formats international phone inputs in **d-mat-component**.
  - **[ngx-doc-viewer](https://www.npmjs.com/package/ngx-doc-viewer) & [mammoth](https://www.npmjs.com/package/mammoth):** Used for file displaying in **d-mat-component** (mammoth for `.doc` file preview).
    
**3. Data processing**
  - **[xlsx-js-style](https://www.npmjs.com/package/xlsx-js-style)**: Excel reading and styled export (Free alternative to XLSX Pro).
  - **[exceljs](https://www.npmjs.com/package/exceljs):** Used for excel file generation with styles.
  - **[date-fns](https://date-fns.org/):** Utilities used for Date object processing.

**4. Document handling**
  - **[zxing/ngx-scanner](https://www.npmjs.com/package/@zxing/ngx-scanner):** Used for scan QR code / Barcode in **NEXT.WMS**.
  - **[angularx-qrcode](https://www.npmjs.com/package/angularx-qrcode):** Used for QR code generation in **NEXT.WMS**.
  - **[ngx-barcode6](https://www.npmjs.com/package/ngx-barcode6):** Used for Barcode generation in **NEXT.WMS**.
  - **[ngx-print](https://www.npmjs.com/package/ngx-print):** Used for printing HTML.


### ⚠️ Migration & Update Guidelines
  When upgrading the workspace to a newer Angular version, follow this strict protocol to avoid dependency hell:
  1. **Compatibility Check:** Before starting, verify that all third-party libraries (especially specialized ones like **@danielmoncada/angular-datetime-picker** or **ngx-barcode6** and .etc) officially support the target Angular version.
  2. **Handling Dependency Conflicts:** If `npm install` or `nx migrate latest` fails due to dependency resolution:
     - **Uninstall** the conflicting libraries temporarily.
     - **Proceed** with the Angular core migration.
     - **Re-install** the libraries one by one, checking for updated versions.

# 📁 Folder Structure & Organization

```
apps/
├── NEXT.{app-name}/
|   ├── public/                        # Static assets (images, icons, manifest files)
|   ├── src/                           # Primary source code
|   |   ├── app/                       # Core application logic.
|   |   |   ├── components/            # Feature-specific UI components used within pages.
|   |   |   ├── guards/                # Angular routing middleware.
|   |   |   ├── interceptors/          # Angular HTTP middleware.
|   |   |   ├── layout/                # Application-level layouts (extensions of shared layouts).
|   |   |   ├── models/                # TypeScript interfaces and types, organized by business modules.
|   |   |   ├── pages/                 # Routable components representing full views.
|   |   |   ├── providers/             # Modularized application configurations and dependency injections.
|   |   |   ├── resolvers/             # Angular routing middleware.
|   |   |   ├── services/              # Data access layer for HTTP requests and server communication.
|   |   |   └── utils/                 # Helper functions specific to the application.
|   |   ├── environments/              # Environment-specific configurations (Dev, Staging, Prod).
|   |   └── (locales/)                 # Translation files for Internationalization (i18n).
```

# 🛠 Prerequisites & Environment Setup

  Before cloning the repository, ensure your local machine meets the following requirements:
  
  - **[Node.js](https://nodejs.org/en/download/current):** 24.3.0 (LTS recommended).
  - **Package Manager:** `npm` (matching yout Node version).
  - **[Nx CLI](https://nx.dev/docs/getting-started/installation):** Install globally to use shorthand commands `npm add --global nx`
  - **[Angular CLI](https://angular.dev/tools/cli/setup-local):** Ensure it matches the workspace version `npm install -g @angular/cli`
  - **[Git](https://git-scm.com/install/windows)**: For version control.

# 🔄 Development Workflow

1. **Standard Commands**
   - **Run Development Server:** `nx serve [app-name]` (e.g., `nx serve NEXT.Retail`)
   - **Build:**
     - Standard: `nx build [app-name]`
     - Docker: Use the predefined Dockerfile to containerize the application for production.
     
2. **Coding & Branching Standards**

   To keep the history searchable and the code clean, follow these patterns:
   - **State Management:** Prioritize modern Angular Signals (recommended). Use RxJS for complex asynchronous streams only.
   - **Issues Creation:** Follow format `{dev-name} - ({app-name}) {short-description}`, remember to set Assignees, Labels and Type for every issue.
   - **Branch Naming:** `{issue-label}/{issue-number}-{short-description}` (e.g., `modification/1198-add-details-to-brand-revenue-chart`).
   - **Conventional Commits:** `#{issue-number} - {dev-name} {done-action}`
  
   ⚠️ **Critical Update: NEXT.Retail (i18n)**
   > When making changes to any files in src/, you must update the localization files:
   > - Navigate to the app directory by `cd apps/NEXT.Retail/src/app`.
   > - Extract new i18n file `nx extract-i18n`.
   > - Compare the newly generated file with `messages.en.xlf`. Update it with the with proper translated terms and verify the source locations.

# 🚀 Deployment

## Docker Image Deployment
  This system supports 2 primary deployment strategies:
  1. **GitHub Actions - Recommended**
     
     The deployment is not automatic on push; it requires a manual trigger through **GitHub Actions** (located in `.github/workflows`).
       1. Ensure all Pull Requests are merged into the `master` branch.
       2. Navigate to the **Actions** tab in GitHub.
       3. Select the workflow named **CI**.
       4. Click **Run workflow**.
       5. Execution: Select branch `master` and specific application you want to build.
       6. Result: This process generates a new Docket Image and pushes it to the registry under `duycaotu/[image-name]` (e.g., `duycaotu/retailclient`, `duycaotu/wholesaleclient`, `duycaotu/taxclient`, `duycaotu/wmsclient`)

  3. **Manual Deployment (Docker-based)**

      For local testing or emergency manual updates, use the predefined Docker configurations:
        1. Standard Build: `nx build [app-name]`.
        2. Containerization: `docker build --build-arg APP_NAME=[app-name] --build-arg BASE_HREF=[app-sub-folder] -t duycaotu/[image-name]`.
        3. Push image if needed: `docker push duycaotu/[image-name]`

## Server Deployment
  After the GitHub Action completes and the image is successfully pushed:
   1. Access the Virtual Machine (VM) via SSH.
   2. Pull the latest image: `docker pull duycaotu/[app-name]`.
   3. Restart: `docker compose up -d`. *Note: This command will recreate the container with the new image. Ensure no other critical processes are interrupted.*

⚠️ **Critical Reminders**
> - **Master Branch Only:** Always ensure the `master` branch is up-to-date with your latest PR before running the CI workflow.
> - **Docker Registry:** Images are pushed to the `duycaotu/` namespace. You can change this registry in this repo `Settings > Security > Secrets and variables > Actions > Repository secrets`, modify the `DOCKER_PASSWORD` and `DOCKER_USERNAME`. Remember to change the registry in Docker compose file on VM side according to this changes.
> - **Nginx & Docker**: If you modify `Dockerfile` or `nginx.template.conf`, `entrypoint.sh`, test the image locally before running the GitHub Action to avoid breaking the production VM.
