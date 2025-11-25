# 🔥 Firestore Deployment Guide

This guide explains how to deploy Firestore indexes and data without affecting your app or other Firebase services.

## 📋 Table of Contents

1. [Deploy Firestore Indexes Only](#deploy-firestore-indexes-only)
2. [Deploy Firestore Data](#deploy-firestore-data)
3. [Deploy Both Indexes and Rules](#deploy-both-indexes-and-rules)
4. [Manual Deployment Commands](#manual-deployment-commands)
5. [Export/Import Data Between Projects](#exportimport-data-between-projects)

---

## 🚀 Deploy Firestore Indexes Only

### Using PowerShell Script (Windows)

```powershell
.\deploy-firestore-indexes.ps1
```

This script will:
- ✅ Check Firebase CLI installation
- ✅ Verify login status
- ✅ Deploy only Firestore indexes
- ✅ Not affect hosting, functions, or other services

### Using Command Line

```bash
firebase deploy --only firestore:indexes
```

---

## 📊 Deploy Firestore Data

Firebase doesn't have a direct "deploy data" command. Instead, you need to use export/import functionality.

### Option 1: Export Data from Source Project

```powershell
# Export data from current project
.\deploy-firestore-data.ps1 -Action export -ProjectId your-project-id

# Or specify export path
.\deploy-firestore-data.ps1 -Action export -ProjectId your-project-id -ExportPath ./firestore-backup
```

### Option 2: Import Data to Target Project

```powershell
# Import data to target project
.\deploy-firestore-data.ps1 -Action import -ProjectId target-project-id -ImportPath ./firestore-backup
```

### Option 3: Using Command Line

```bash
# Export data
firebase firestore:export ./firestore-export --project your-project-id

# Import data
firebase firestore:import ./firestore-export --project target-project-id
```

---

## 🔐 Deploy Both Indexes and Rules

### Using PowerShell Script

```powershell
.\deploy-firestore-only.ps1
```

This script deploys:
- ✅ Firestore indexes (`firestore.indexes.json`)
- ✅ Firestore security rules (`firestore.rules`)
- ❌ Does NOT deploy hosting or other services

### Using Command Line

```bash
firebase deploy --only firestore:indexes,firestore:rules
```

---

## 📝 Manual Deployment Commands

### Deploy Only Firestore Indexes

```bash
firebase deploy --only firestore:indexes
```

### Deploy Only Firestore Rules

```bash
firebase deploy --only firestore:rules
```

### Deploy Both Indexes and Rules

```bash
firebase deploy --only firestore:indexes,firestore:rules
```

### Deploy Everything (NOT RECOMMENDED for data-only deployment)

```bash
firebase deploy
```

---

## 🔄 Export/Import Data Between Projects

### Step 1: Export Data from Source Project

```bash
# Login to Firebase
firebase login

# Select source project
firebase use source-project-id

# Export data
firebase firestore:export ./firestore-export --project source-project-id
```

### Step 2: Import Data to Target Project

```bash
# Select target project
firebase use target-project-id

# Import data (WARNING: This will overwrite existing data!)
firebase firestore:import ./firestore-export --project target-project-id
```

### Step 3: Deploy Indexes to Target Project

```bash
# Deploy indexes
firebase deploy --only firestore:indexes --project target-project-id
```

---

## 📁 File Structure

```
your-project/
├── firebase.json              # Firebase configuration
├── firestore.indexes.json     # Firestore indexes definition
├── firestore.rules            # Firestore security rules
├── deploy-firestore-indexes.ps1    # Deploy indexes script
├── deploy-firestore-data.ps1       # Export/import data script
├── deploy-firestore-only.ps1      # Deploy indexes + rules script
└── scripts/
    └── seed-firestore-data.js     # Seed sample data script
```

---

## ⚠️ Important Notes

### Index Deployment

- Index creation may take several minutes to complete
- You can monitor progress in Firebase Console: https://console.firebase.google.com/project/_/firestore/indexes
- Existing indexes won't be deleted unless removed from `firestore.indexes.json`

### Data Export/Import

- **Export** creates a backup of your Firestore data
- **Import** will **overwrite** existing data in the target project
- Always backup before importing to a production project
- Export/import operations can take a long time for large databases

### Security Rules

- Rules are deployed immediately
- Test rules in Firebase Console before deploying to production
- Use Firebase Emulator for local testing

---

## 🎯 Common Use Cases

### Use Case 1: Deploy Indexes to Production

```powershell
# 1. Switch to production project
firebase use production-project-id

# 2. Deploy indexes only
.\deploy-firestore-indexes.ps1
```

### Use Case 2: Copy Data from Dev to Production

```powershell
# 1. Export from dev project
firebase use dev-project-id
.\deploy-firestore-data.ps1 -Action export -ProjectId dev-project-id

# 2. Import to production project
firebase use production-project-id
.\deploy-firestore-data.ps1 -Action import -ProjectId production-project-id -ImportPath ./firestore-export
```

### Use Case 3: Update Rules and Indexes

```powershell
# Deploy both without affecting hosting
.\deploy-firestore-only.ps1
```

---

## 🔍 Troubleshooting

### Issue: "Firebase CLI not found"

**Solution:**
```bash
npm install -g firebase-tools
```

### Issue: "Not logged in to Firebase"

**Solution:**
```bash
firebase login
```

### Issue: "No project selected"

**Solution:**
```bash
firebase use --add
# Select your project from the list
```

### Issue: "Index creation failed"

**Solution:**
- Check `firestore.indexes.json` for syntax errors
- Verify field names match your Firestore collections
- Check Firebase Console for detailed error messages

### Issue: "Export/Import timeout"

**Solution:**
- Large databases may take hours to export/import
- Use Firebase Console for very large databases
- Consider exporting specific collections only

---

## 📚 Additional Resources

- [Firebase Firestore Documentation](https://firebase.google.com/docs/firestore)
- [Firestore Indexes Guide](https://firebase.google.com/docs/firestore/query-data/indexes)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase CLI Reference](https://firebase.google.com/docs/cli)

---

## ✅ Quick Reference

| Task | Command |
|------|---------|
| Deploy indexes only | `firebase deploy --only firestore:indexes` |
| Deploy rules only | `firebase deploy --only firestore:rules` |
| Deploy indexes + rules | `firebase deploy --only firestore:indexes,firestore:rules` |
| Export data | `firebase firestore:export ./export-path` |
| Import data | `firebase firestore:import ./import-path` |
| List projects | `firebase projects:list` |
| Switch project | `firebase use project-id` |

---

**Your Firestore deployment is ready! 🚀**

