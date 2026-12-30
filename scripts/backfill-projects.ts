/**
 * One-time idempotent backfill: copies the legacy hardcoded project metadata
 * (`PROJECT_YEAR`, `PROJECT_ROLE`, `PROJECT_CONTENT`) into the new `projects`
 * columns added by `supabase/migrations/0004_progress_and_case_studies.sql`.
 *
 * Run once after applying migration 0004:
 *   npx tsx scripts/backfill-projects.ts
 */
import { config } from "dotenv";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { ProjectCaseStudyData, ProjectCategory } from "@/lib/supabase/types";

config({ path: resolve(process.cwd(), ".env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface BackfillEntry {
  category: ProjectCategory;
  year: number;
  role?: string;
  featured?: boolean;
  case_study: ProjectCaseStudyData;
}

const BACKFILL_BY_SLUG: Record<string, BackfillEntry> = {
  "dhakaiaa-jamdani-e-commerce": {
    category: "ecommerce-ops",
    year: 2024,
    role: "Solo Developer",
    featured: true,
    case_study: {
      overview:
        "A comprehensive e-commerce solution built with Next.js and modern web technologies. This platform showcases traditional Dhakaiaa Jamdani products with a seamless shopping experience.",
      features: [
        "**Modern UI/UX**: Clean, responsive design with Tailwind CSS and DaisyUI",
        "**Advanced Product Catalog**: Filtering, sorting, and search functionality",
        "**Secure Authentication**: User registration, login, and profile management",
        "**Shopping Cart & Checkout**: Full e-commerce functionality with order tracking",
        "**Admin Dashboard**: Complete product and order management system",
        "**Email Integration**: Automated order confirmations and notifications",
        "**Database Management**: PostgreSQL with Supabase for real-time data",
        "**Payment Integration**: Secure payment processing",
        "**Responsive Design**: Mobile-first approach for all devices",
      ],
      technical_decisions: [
        "**Frontend**: Next.js 14 with TypeScript for type safety",
        "**State Management**: Redux Toolkit for efficient state handling",
        "**Backend**: Supabase for database, authentication, and storage",
        "**Styling**: Tailwind CSS with DaisyUI components",
        "**Email Services**: Resend and Nodemailer for transactional emails",
        "**Deployment**: Vercel with optimized performance",
      ],
      metrics: [],
    },
  },
  "ai-powered-physics-chatbot": {
    category: "ai",
    year: 2025,
    role: "Solo Developer",
    case_study: {
      overview:
        "An advanced chatbot application designed to help students with physics concepts using Retrieval-Augmented Generation (RAG) and Google's Gemini API.",
      features: [
        "**Intelligent Q&A**: Natural language processing for physics queries",
        "**RAG Architecture**: Combines retrieval and generation for accurate responses",
        "**Context-Aware**: Maintains conversation context for better understanding",
        "**Educational Focus**: Specialized knowledge base for physics concepts",
        "**Real-time Responses**: Fast and accurate answer generation",
        "**User-Friendly Interface**: Clean and intuitive chat interface",
      ],
      technical_decisions: [
        "**Backend Framework**: Flask for lightweight and efficient API",
        "**AI/ML Stack**: LangChain for workflow orchestration",
        "**Language Model**: Google Gemini API for advanced reasoning",
        "**Vector Database**: Efficient similarity search for relevant content",
        "**NLP Pipeline**: Advanced text processing and understanding",
        "**Deployment**: Scalable cloud infrastructure",
      ],
      metrics: [],
    },
  },
  "stock-price-prediction-system": {
    category: "ai",
    year: 2024,
    role: "Solo Developer",
    case_study: {
      overview:
        "A sophisticated machine learning system for predicting stock prices using advanced algorithms and technical analysis indicators.",
      features: [
        "**Multiple ML Models**: LSTM, GRU, and traditional algorithms",
        "**Technical Indicators**: RSI, MACD, Moving Averages, Bollinger Bands",
        "**Data Processing**: Real-time data fetching and preprocessing",
        "**Visualization**: Interactive charts and performance metrics",
        "**Backtesting**: Historical performance validation",
        "**Risk Assessment**: Volatility and risk metrics calculation",
      ],
      technical_decisions: [
        "**Deep Learning Models**: LSTM and GRU for time series prediction",
        "**Feature Engineering**: Technical indicators and market sentiment",
        "**Data Sources**: Multiple financial APIs for comprehensive data",
        "**Performance Metrics**: Accuracy, MSE, MAE, and Sharpe ratio",
        "**Visualization**: Matplotlib and Plotly for data representation",
        "**Model Optimization**: Hyperparameter tuning and cross-validation",
      ],
      outcome:
        "Achieved high prediction accuracy on multiple stock indices with a comprehensive backtesting framework and interactive visualization dashboard.",
      metrics: [],
    },
  },
  "hospital-management-system": {
    category: "full-stack",
    year: 2025,
    role: "Solo Developer",
    case_study: {
      overview:
        "A complete hospital management solution built with Django framework, featuring comprehensive patient care and administrative functionalities.",
      features: [
        "**Patient Management**: Registration, medical records, and history tracking",
        "**Appointment System**: Scheduling, reminders, and calendar integration",
        "**Staff Management**: Doctor and nurse profiles, schedules, and assignments",
        "**Medical Records**: Secure storage and retrieval of patient data",
        "**Billing System**: Invoice generation and payment tracking",
        "**Pharmacy Integration**: Medication management and inventory",
        "**Reports & Analytics**: Healthcare statistics and performance metrics",
      ],
      technical_decisions: [
        "**Security**: Role-based access control and data encryption",
        "**Database Design**: Normalized PostgreSQL schema",
        "**API Integration**: RESTful APIs for external system connectivity",
        "**Backend**: Django with robust ORM and security features",
        "**Deployment**: Docker containerization for scalability",
      ],
      metrics: [],
    },
  },
  "cgpa-calculator": {
    category: "full-stack",
    year: 2024,
    case_study: {
      overview:
        "A user-friendly web application for calculating Cumulative Grade Point Average (CGPA) with advanced features for academic planning.",
      features: [
        "**Grade Calculation**: Accurate CGPA and GPA calculations",
        "**Course Management**: Add, edit, and delete course entries",
        "**Credit Hours**: Support for variable credit hour courses",
        "**Data Persistence**: Local storage for saving calculations",
        "**Academic Planning**: What-if scenarios for grade improvement",
        "**Export Options**: PDF and Excel export functionality",
      ],
      technical_decisions: [
        "**Frontend Framework**: React with modern hooks and state management",
        "**Data Storage**: Browser local storage for persistence",
        "**Calculations**: Accurate weighted average algorithms",
        "**Validation**: Input validation and error handling",
      ],
      outcome:
        "Helps students track academic progress, run what-if grade planning scenarios, and export formatted grade sheets across multiple grading scales.",
      metrics: [],
    },
  },
};

async function main() {
  for (const [slug, entry] of Object.entries(BACKFILL_BY_SLUG)) {
    const { error } = await supabase
      .from("projects")
      .update({
        visibility: "public",
        category: entry.category,
        year: entry.year,
        role: entry.role ?? null,
        featured: entry.featured ?? false,
        case_study: entry.case_study,
      })
      .eq("slug", slug);

    if (error) {
      console.error(`Failed to backfill ${slug}: ${error.message}`);
      process.exitCode = 1;
    } else {
      console.log(`Backfilled ${slug}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
