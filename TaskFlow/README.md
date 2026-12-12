# TaskFlow — Smart Task Manager

A responsive task management dashboard built with HTML, CSS and vanilla JavaScript. Task data is stored locally in the browser.

## Features

- Create, edit, delete and duplicate tasks
- Personal, Work, Study and Shopping categories
- High, Medium and Low priorities
- Pending, In Progress and Completed statuses
- Due dates and overdue task indicators
- Search, filter and sort tasks
- Dashboard statistics and productivity charts
- Monthly, weekly and list calendar views
- Dark and light themes
- Browser local storage persistence
- CSV export
- Browser deadline notifications (while the app is open)
- Responsive layout for desktop, tablet and mobile

## Run locally

1. Download or clone this repository.
2. Open the `TaskFlow` folder in Visual Studio Code.
3. Open `index.html` in a browser, or use the VS Code Live Server extension.
4. Keep an internet connection for Chart.js, FullCalendar and Google Fonts CDN resources.

No backend, database, Docker or build step is required.

## Data and privacy

Tasks are stored in your browser's `localStorage`. They are not automatically uploaded to a server and will not sync between browsers or devices. Clearing browser site data can remove locally stored tasks. Export a CSV backup when needed.

## Notifications

Click the notification icon and allow browser notifications. TaskFlow checks for tasks due today or tomorrow while the page is open. It is not a background push-notification service; keep the app open to receive reminders.

## Project structure

```text
TaskFlow/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
├── assets/
├── README.md
└── .gitignore
```

## Libraries

- [Chart.js](https://www.chartjs.org/)
- [FullCalendar](https://fullcalendar.io/)

## Future improvements

- Backend authentication and cloud synchronization
- Recurring tasks
- Drag-and-drop task scheduling
- Shared team workspaces
