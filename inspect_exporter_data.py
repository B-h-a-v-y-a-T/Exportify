import pandas as pd

# Load the Excel file
xls = pd.ExcelFile(r'C:\Users\bhavy\Downloads\EXIM_DatasetAlgo_Hackathon.xlsx')
print('Sheet names:', xls.sheet_names)
print()

for sheet in xls.sheet_names:
    df = pd.read_excel(xls, sheet)
    print(f'Sheet: {sheet}')
    print(f'Shape: {df.shape}')
    print(f'Columns: {list(df.columns)}')
    print(f'\nFirst 3 rows:')
    print(df.head(3))
    print('\n' + '='*80 + '\n')
