# 🎯 Goal-Tracker

## Weight Loss Tracking Application

### 📌 Project Description

**Goal-Tracker** is a simple web application developed using Angular to help users track their weight-loss goals and monitor their progress.

The application allows users to enter their current weight, set a target weight, and keep track of changes as they work toward achieving their personal weight-loss goals.

The main purpose of this project is to provide a simple and user-friendly tool that encourages users to stay motivated and monitor their progress toward a healthier lifestyle.

### ✨ Main Features

- **Current Weight:** Enter and update your current weight.
- **Target Weight:** Set your desired weight goal.
- **Weight Tracking:** Record weight changes over time.
- **Progress Overview:** View the difference between current and target weight.
- **Simple Interface:** Easy-to-use design with straightforward navigation.

### 🛠️ Technologies Used

- Angular
- TypeScript
- HTML5
- CSS3
- Git and GitHub

### 👥 Team Members

This project is developed by:

- Mario
- Iris
- Maria
- Walied

### 🚀 Installation and Setup

#### Prerequisites

Before running the application, make sure you have installed:

- Node.js
- Angular CLI
- Git

#### Steps to Run the Project

**1. Clone the repository**

```bash
git clone https://github.com/MarioCalitri/Goal-Tracker
```

**2. Open the project folder**

```bash
cd goal-tracker
```

**3. Install project dependencies**

```bash
npm install
```

**4. Start the Angular development server**

```bash
ng serve
```

**5. Open the application**

Navigate to:

http://localhost:4200/

### 🎯 Project Objectives

- Practice developing a web application using Angular.
- Understand the basics of TypeScript, HTML, and CSS.
- Learn how to create and manage user input forms.
- Apply basic programming concepts to a practical project.
- Develop teamwork and collaboration skills using GitHub.

### 📚 Project Purpose

This application is developed as part of an academic assignment to demonstrate our understanding of Angular development and front-end web technologies.

Goal-Tracker — Team Work Split (Angular + PHP/MySQL)
1. Mario — Auth, Routing & Repo Setup
Angular: AuthService, AuthGuard, LoginComponent, RegisterComponent, NavbarComponent, and app.routes.ts

PHP / MySQL: users and weight_entries SQL schema, config/db.php, config/cors.php, register.php, login.php

Deliverable: Users can register, log in, stay routed cleanly, and log out.

2. Iris — Progress Overview & Dashboard
Angular: DashboardComponent and ProgressOverviewComponent

Displays: Starting weight, current weight, target weight, remaining weight to lose (current - target), and overall progress bar/summary

Deliverable: Main dashboard layout pulling live data from WeightTrackerService and ProgressOverviewComponent.

3. Maria — Target Setup & Weight Logging Forms
Angular: WeightSetupComponent and WeightEntryFormComponent

Features: Set/update target_weight and submit new weight entries (weight, logged_date, optional note) with form validation

Deliverable: Working forms that send updates through WeightTrackerService and refresh the dashboard/history.

4. Walied — History Table & Backend CRUD Endpoints
Angular: WeightHistoryComponent (table/list of weight entries, change from previous entry, and delete button)

PHP: target.php (GET/PUT target weight) and entries.php (GET list, POST add, DELETE entry scoped to logged-in user_id)

Deliverable: Full persistence of target weight and weight entries in MySQL with history display and deletion.

Shared Agreement Before Coding (Day 1)
API Base URL: Agree on one PHP folder path (e.g., http://localhost/goal-tracker/api/).

Field Names: Match exact JSON keys across PHP and Angular (id, name, email, target_weight, weight, logged_date, note).

Git Workflow: Branch per feature (feature/auth, feature/dashboard, feature/forms, feature/history), open a PR, and test against local MySQL before merging to main.

### 📄 License

This project is created for educational purposes only.
