# Library Management System

A full-stack **Library Management System** built to manage books, users, borrowing records, and library operations efficiently.

## Project Structure

```bash
LibraryManagementSystem/
│── frontend/      # Frontend application (React/Vite)
│── backend/       # Backend server/API
│── src/           # Java source files
│── lib/           # External libraries (JAR files)
│── .gitignore
│── README.md
```

---

## Features

* Add, update, and delete books
* Search books by title, author, or category
* User registration and login
* Borrow and return books
* Track issued books
* Database integration using JDBC/MySQL
* Frontend and backend integration

---

## Technologies Used

### Frontend

* React.js
* Vite
* HTML
* CSS
* JavaScript

### Backend

* Node.js / Express.js (if applicable)

### Database

* MySQL

### Java

* JDBC
* JDK 17+

---

## Installation

### Clone the repository

```bash
git clone https://github.com/yourusername/LibraryManagementSystem.git
cd LibraryManagementSystem
```

---

## Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## Setup Backend

```bash
cd backend
npm install
npm run dev
```

---

## Setup Database

1. Open MySQL Workbench
2. Create database:

```sql
CREATE DATABASE library_db;
```

3. Import SQL schema or create required tables.

---

## Run Java Files

Compile:

```bash
javac -cp ".;lib/mysql-connector-j-9.x.x.jar" src/*.java
```

Run:

```bash
java -cp ".;lib/mysql-connector-j-9.x.x.jar;src" Main
```

---

## Future Improvements

* Admin dashboard
* Fine calculation system
* Email notifications
* Book reservation system
* Role-based authentication

---

## Author

**Anshul Sharma**
Bachelor Student in Computer Science Engineering
Chandigarh University
