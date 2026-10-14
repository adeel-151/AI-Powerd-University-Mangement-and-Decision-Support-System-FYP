# UniSmart AI
## AI-Powered University Management & Decision Support System

### Overview
UniSmart AI is a comprehensive university management platform that leverages artificial intelligence to enhance academic administration, student services, and institutional decision-making.

### Technology Stack
- **Frontend**: React.js + Tailwind CSS + shadcn/ui
- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL
- **AI Service**: Python + FastAPI
- **Real-time**: WebSocket

### Project Structure
```
unismart-ai/
├── frontend/          # React client application
├── backend/           # Node.js + Express REST API
├── ai-service/        # Python FastAPI AI service
├── database/          # PostgreSQL migrations, seeds, and docs
├── docs/              # Complete project documentation
├── tests/             # Cross-service and end-to-end tests
├── infrastructure/    # Deployment and operations configuration
├── scripts/           # Development and maintenance scripts
└── .github/           # GitHub workflows and issue templates
```

### Quick Start

#### Prerequisites
- Node.js >= 18.0.0
- Python >= 3.10
- PostgreSQL >= 15
- npm >= 9.0.0

#### Installation
```bash
# Install Node.js dependencies (frontend + backend)
npm install

# Install Python AI service dependencies
cd ai-service
pip install -r requirements.txt
cd ..
```

#### Development
```bash
# Run frontend and backend concurrently
npm run dev

# Run AI service separately
npm run dev:ai

# Or run services individually
npm run dev:frontend
npm run dev:backend
```

#### Using Docker
```bash
docker-compose up -d
```

### User Roles
- **Student**: Academic dashboard, attendance, grades, AI copilot
- **Teacher**: Course management, assessments, student insights
- **Department Admin**: Department analytics, complaints, reports
- **Super Admin**: System-wide configuration and governance

### License
This project is developed as a Final Year Project (FYP).
