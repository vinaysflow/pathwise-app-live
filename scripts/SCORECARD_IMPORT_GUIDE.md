# College Scorecard Import Guide

## Overview

The `importCollegeScorecard.cjs` script imports college data from the U.S. Department of Education's College Scorecard dataset into your Supabase database.

## Prerequisites

1. **Download College Scorecard Data**
   - Visit: https://collegescorecard.ed.gov/data/
   - Download the most recent "Institution-level data" CSV file
   - Default expected location: `/Users/vinaytripathi/Downloads/College_Scorecard_Raw_Data_10032025/MERGED2023_24_PP.csv`

2. **Environment Setup**
   - Ensure `.env` file contains:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`

3. **Dependencies**
   - All required packages are already installed:
     - `@supabase/supabase-js`
     - `csv-parse`
     - `dotenv`

## Features

- **Dry-Run Mode**: Test import without database changes
- **Batch Processing**: Process schools in configurable batches (default: 100)
- **Validation**: Comprehensive data validation before import
- **Upsert Logic**: Updates existing schools, inserts new ones
- **Progress Tracking**: Real-time progress display
- **Error Reporting**: Detailed error summaries
- **Filtering**: Filter by degree type (bachelor, associate, or all)

## Command-Line Options

| Option | Description | Default |
|--------|-------------|---------|
| `--dry-run` | Simulate import without DB changes | false |
| `--limit N` | Process only first N schools | null (all) |
| `--filter-type TYPE` | Filter: bachelor, associate, all | bachelor |
| `--batch-size N` | Schools per batch | 100 |
| `--csv-path PATH` | Custom CSV file path | See prerequisites |

## Usage Examples

### 1. Test Run (Recommended First Step)
```bash
# Test with 10 schools, no database changes
node scripts/importCollegeScorecard.cjs --dry-run --limit 10
```

### 2. Import All 4-Year Bachelor/Graduate Schools
```bash
# This will import ~2,263 schools (PREDDEG = 3 or 4)
node scripts/importCollegeScorecard.cjs --filter-type bachelor
```

### 3. Import 2-Year Associate Degree Schools
```bash
node scripts/importCollegeScorecard.cjs --filter-type associate
```

### 4. Import All Institutions
```bash
# This will import all ~6,429 schools
node scripts/importCollegeScorecard.cjs --filter-type all
```

### 5. Custom Batch Size
```bash
# Useful for slower connections or to control load
node scripts/importCollegeScorecard.cjs --batch-size 50
```

### 6. Custom CSV Path
```bash
node scripts/importCollegeScorecard.cjs --csv-path /path/to/custom.csv --dry-run
```

## Sample Output

```
🚀 Starting College Scorecard Import
================================================================================
📁 Source: MERGED2023_24_PP.csv
🔧 Mode: DRY RUN (no database changes)

⏳ Parsing CSV... Done (5.1s)
📊 Total Rows: 6,429
🎯 Filter: 4-year bachelor/graduate degree institutions
✅ Found 2,263 matching institutions
🎯 Limiting to first 10 schools

📦 Processing Batch 1/1 (10 schools)...
  ✅ Would insert: 8
  ✅ Would update: 2
  Duration: 1ms

================================================================================
✅ IMPORT COMPLETE (DRY RUN)
================================================================================
Total Processed: 10
  ✅ Would insert: 8
  ✅ Would update: 2
Duration: 5.1s

💡 To perform actual import, run without --dry-run flag
```

## Data Mapping

The script uses helper functions from:
- `test_scorecard_sample.cjs` - Maps College Scorecard fields to our schema
- `test_scorecard_validation.cjs` - Validates data quality

### Key Field Mappings

| College Scorecard | Our Schema | Description |
|-------------------|------------|-------------|
| UNITID | college_scorecard_id | Unique identifier |
| INSTNM | name | Institution name |
| ADM_RATE | acceptance_rate | Admission rate (converted to %) |
| SATVR25 + SATMT25 | sat_25th | SAT 25th percentile (composite) |
| SATVR75 + SATMT75 | sat_75th | SAT 75th percentile (composite) |
| ACTCM25 | act_25th | ACT 25th percentile |
| ACTCM75 | act_75th | ACT 75th percentile |
| UGDS | enrollment | Undergraduate enrollment |
| CITY | city | City |
| STABBR | state_code | State code (2-letter) |
| CONTROL | type | Public/Private/For-profit |
| TUITIONFEE_IN | tuition_in_state | In-state tuition |
| TUITIONFEE_OUT | tuition_out_of_state | Out-of-state tuition |

## Validation Rules

The script validates all data before import:

- **Acceptance Rate**: 0.1% - 99.9%
- **SAT Scores**: 400 - 1600 (composite)
- **ACT Scores**: 1 - 36
- **Enrollment**: > 0 and < 100,000
- **School Name**: Required, non-empty
- **State Code**: Required, 2 characters
- **School Type**: Must be Public, Private, or For-profit

Schools failing validation are skipped and reported in error summary.

## Upsert Logic

The script uses Supabase's upsert functionality:

1. **Match by**: `college_scorecard_id` (UNITID from Scorecard)
2. **If exists**: UPDATE the school record with new data
3. **If not exists**: INSERT a new school record
4. **Conflict resolution**: `onConflict: 'college_scorecard_id'`

This ensures:
- No duplicate schools are created
- Existing schools are updated with latest data
- New schools are added seamlessly

## Error Handling

The script provides detailed error reporting:

### Validation Errors
Schools that fail validation rules (e.g., invalid acceptance rate):
```
❌ Validation Errors (2):
   Heritage Christian University (ID: 101453)
      - Invalid acceptance rate: 100
   Harding University (ID: 107044)
      - Invalid acceptance rate: 100
```

### Database Errors
Schools that fail to insert/update in database:
```
❌ Database Errors (1):
   Example University (ID: 123456)
      - Duplicate key violation
```

### Processing Errors
Unexpected errors during processing:
```
❌ Processing Errors (1):
   Unknown School (ID: Unknown)
      - Cannot read property 'INSTNM' of undefined
```

## Best Practices

### Initial Import
1. **Test first**: Run with `--dry-run --limit 10` to verify everything works
2. **Test filtering**: Run with `--dry-run --limit 100` for each filter type
3. **Full import**: Remove `--dry-run` and run full import

### Regular Updates
1. **Download latest data**: College Scorecard is updated annually
2. **Run with dry-run**: Check for validation issues
3. **Review error report**: Fix any data quality issues
4. **Execute update**: Run without dry-run to update database

### Performance Tips
- Use `--batch-size 50` for slower connections
- Use `--limit` during development/testing
- Run during off-peak hours for large imports

## Troubleshooting

### CSV File Not Found
```
❌ CSV file not found: /path/to/file.csv
```
**Solution**: Download CSV or specify correct path with `--csv-path`

### Missing Supabase Credentials
```
❌ Missing Supabase credentials in .env file
```
**Solution**: Ensure `.env` contains `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`

### High Validation Failure Rate
**Solution**:
- Check data quality in source CSV
- Review validation rules in `test_scorecard_validation.cjs`
- Some failures are expected (e.g., schools with 100% acceptance rate)

### Database Connection Issues
**Solution**:
- Verify Supabase credentials
- Check network connection
- Ensure Supabase project is active

## Data Quality Notes

### Expected Validation Failures
Some schools may legitimately fail validation:
- Schools with 100% acceptance rates (validation max is 99.9%)
- Schools with incomplete data (NULL values are generally accepted)
- Schools with unusual enrollment numbers

### NULL Values
The script handles NULL values appropriately:
- NULL acceptance rates are accepted (not all schools report this)
- NULL test scores are accepted (test-optional schools)
- NULL enrollment is accepted (some schools don't report)

### Data Completeness
College Scorecard data varies by institution:
- Public universities tend to have more complete data
- Small private colleges may have limited data
- Test-optional schools may lack SAT/ACT data

## Next Steps After Import

1. **Verify Import**:
   ```sql
   SELECT COUNT(*) FROM schools WHERE data_source = 'College Scorecard 2023-24';
   ```

2. **Check Data Quality**:
   ```sql
   SELECT
     COUNT(*) as total,
     COUNT(acceptance_rate) as has_acceptance_rate,
     COUNT(sat_25th) as has_sat,
     COUNT(act_25th) as has_act
   FROM schools
   WHERE data_source = 'College Scorecard 2023-24';
   ```

3. **Review Top Schools**:
   ```sql
   SELECT name, acceptance_rate, sat_25th, act_25th, enrollment
   FROM schools
   WHERE data_source = 'College Scorecard 2023-24'
   ORDER BY acceptance_rate ASC
   LIMIT 10;
   ```

## Related Scripts

- `test_scorecard_sample.cjs` - Data analysis and mapping functions
- `test_scorecard_validation.cjs` - Validation rules and tests
- Both scripts include comprehensive test suites

## Support

For issues or questions:
1. Check error messages in console output
2. Review validation errors
3. Verify CSV file format matches expected structure
4. Check Supabase database schema matches expected fields
