import pandas as pd

# Load the exporter sheet
df = pd.read_excel(r'C:\Users\bhavy\Downloads\EXIM_DatasetAlgo_Hackathon.xlsx', 
                   sheet_name='Exporter_LiveSignals_v5_Updated')

print(f"Total Exporters: {len(df)}")
print(f"\nColumns: {list(df.columns)}")
print(f"\nSample exporter records:")
print(df.head(5))

print(f"\n\nIndustry distribution:")
print(df['Industry'].value_counts())

print(f"\n\nCertification distribution:")
print(df['Certification'].value_counts())

print(f"\n\nState distribution (top 10):")
print(df['State'].value_counts().head(10))

print(f"\n\nCapacity stats:")
print(df['Manufacturing_Capacity_Tons'].describe())

print(f"\n\nUnique Exporter IDs (first 10):")
print(df['Exporter_ID'].head(10).tolist())
