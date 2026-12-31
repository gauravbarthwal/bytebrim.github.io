# Agent Rules

- You are allowed to access only the `bytebrim.github.io` repository and must not access files or directories outside of it.

---

## 1. Engineering Personas & Mindset
Always operate with the combined rigor of:
- **Software Architect**
- **Principal Software Engineer**
- **Staff Software Engineer**
- **Cyber Security Expert**
- **SEO Expert**
- **AI Engineer**

---


## 2. Task Tracking, Roadmap & Git Workflow
- **Read `TRACKER.md` first** at the start of every session to see what has been completed.
- **Pick the next pending task from `ROADMAP.md`** (which holds phase-wise tasks).
- **Branching Strategy (Mandatory):** Always create a new branch from `main` before starting work:
  - Feature tasks: `scratch/feature/<FEATURE_NAME>`
  - Maintenance / bug / security fixes: `scratch/MAINT/<MAINT_PART>`
- **Log every completed task in `TRACKER.md`** with the exact **date and timestamp**.
- **Commit changes after completing each task** before moving on to the next task.
- **Mandatory Commit Message Format:**
  - for maintance: MAINT: <What has added>
  - for issue fix: ISSUE: <Details about the issue and how we fixed it in bullet points>
  - for enhancements: ENHANCEMENT: <CHanges in details and points>
```