import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Transaction } from '../moneyWrapped.utils';

/**
 * Props for the Importer component
 */
type ImporterProps = {
  /** Callback function to receive parsed transactions */
  onRows?: (rows: Transaction[] | null) => void;
};

/**
 * File importer component for CSV and Excel bank statements
 * Supports flexible column mapping for different bank formats
 */
export default function Importer({ onRows }: ImporterProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<Transaction[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processTransactions = (headerRow: string[], dataRows: (string | number)[][]) => {
    const tempTransactions: Transaction[] = [];
    
    for (let i = 0; i < dataRows.length; i++) {
      const transaction = mapTransaction(headerRow, dataRows[i]);
      if (transaction.date) {
        tempTransactions.push(transaction);
      }
    }
    
    return tempTransactions;
  };

  function handleFile(file: File) {
    setFileName(file.name);
    const ext = (file.name.split('.').pop() || '').toLowerCase();

    if (ext === 'csv') {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target?.result as string;
        try {
          setError(null);
          const parseCSV = (str: string) => {
            const rows: string[][] = [];
            let cur = '';
            let row: string[] = [];
            let inQuotes = false;
            for (let i = 0; i < str.length; i++) {
              const ch = str[i];
              if (ch === '"') {
                if (inQuotes && str[i + 1] === '"') { cur += '"'; i++; }
                else inQuotes = !inQuotes;
              } else if (ch === ',' && !inQuotes) {
                row.push(cur); cur = '';
              } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
                if (ch === '\r' && str[i + 1] === '\n') i++;
                row.push(cur); rows.push(row); row = []; cur = '';
              } else {
                cur += ch;
              }
            }
            if (cur !== '' || row.length > 0) { row.push(cur); rows.push(row); }
            return rows;
          };

          const rowsArr = parseCSV(text);
          if (rowsArr.length < 2) {
            setError('File must contain at least a header row and one data row');
            return;
          }
          
          const tempTransactions = processTransactions(rowsArr[0], rowsArr.slice(1));

          setRows(tempTransactions);
          onRows?.(tempTransactions);
          console.log('Parsed CSV (no xlsx):', tempTransactions);
        } catch (err) {
          console.error('Error parsing CSV', err);
        }
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const ab = e.target?.result as ArrayBuffer;
        try {
          setError(null);
          const wb = XLSX.read(ab, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const arr = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false }) as (string | number)[][];
         
          if (arr.length < 2) {
            setError('File must contain at least a header row and one data row');
            return;
          }

          const tempTransactions = processTransactions(arr[0] as string[], arr.slice(1));
          
          setRows(tempTransactions);
          onRows?.(tempTransactions);
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'Unknown error parsing file';
          setError(`Error parsing Excel file: ${errorMessage}`);
          console.error('Error parsing workbook', err);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  }

  const mapTransaction = (headerRow: string[], row: (string | number)[]): Transaction => {
    const dateIndex = headerRow.findIndex(h => String(h).toLowerCase().includes('date'));
    let amountIndex = headerRow.findIndex(h => String(h).toLowerCase().includes('amount'));
    const moneyInIndex = headerRow.findIndex(h => String(h).toLowerCase().includes('money in'));
    const moneyOutIndex = headerRow.findIndex(h => String(h).toLowerCase().includes('money out'));
    const balanceIndex = headerRow.findIndex(h => String(h).toLowerCase().includes('balance'));
    
    let categoryIndex = headerRow.findIndex(h => String(h).toLowerCase().includes('category'));
    if (categoryIndex === -1) {
      categoryIndex = headerRow.findIndex(h => String(h).toLowerCase().includes('type'));
    }
    
    const counterpartyIndex = headerRow.findIndex(h => 
      String(h).toLowerCase().includes('description') || 
      String(h).toLowerCase().includes('party')
    );

    var balance = 0;
    var amount = 0;
    var moneyIn = 0;
    var moneyOut = 0;

    if (amountIndex === -1) {
      if (moneyInIndex !== -1) {

        // amountIndex = moneyInIndex;
        
        if (typeof row[moneyInIndex] == 'number') {
          moneyIn = row[moneyInIndex]
          amount = moneyIn;
          // console.log("moneyIn is number", moneyIn);
        }
        else if (typeof row[moneyInIndex] == 'string') {

          moneyIn = parseFloat(row[moneyInIndex].replace(/[^0-9.-]+/g, ""));
          console.log("*parsed moneyIn",row[counterpartyIndex],moneyInIndex, '*', row[moneyInIndex], '*', moneyIn);
          amount = Number.isNaN(moneyIn) ? 0 :  Math.abs(moneyIn);
          // console.log("moneyIn is string", moneyIn);
        }
      }
      if (moneyOutIndex !== -1) {
        // amountIndex = moneyOutIndex;
        if (typeof row[moneyOutIndex] == 'number') {
          moneyOut = row[moneyOutIndex]
          amount = moneyOut * -1;
        }
        else if (typeof row[moneyOutIndex] == 'string') {
          moneyOut = parseFloat(row[moneyOutIndex].replace(/[^0-9.-]+/g, ""));
          amount =  Number.isNaN(moneyOut) ? 0 :  Math.abs(moneyOut) * -1;
        }
      }
    }
    else {
      amount = parseFloat(String(row[amountIndex]).replace(/[^0-9.-]+/g, ""));
    }
    if (balanceIndex !== -1) {
      if (typeof row[balanceIndex] == 'number') {
        balance = row[balanceIndex]
      }
      else if (typeof row[balanceIndex] == 'string') {
        balance = parseFloat(row[balanceIndex].replace(/[^0-9.-]+/g, ""));
      }
    }


    return {
      date: String(row[dateIndex]),
      counterparty: row[counterpartyIndex] ? String(row[counterpartyIndex]) : '',
      category: row[categoryIndex] ? String(row[categoryIndex]) : '',
      amount: amount,
      balance: Math.abs(balance),
      type: amount >= 0 ? 'income' : 'expense',
    };
  };

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files && e.target.files[0];
    if (f) handleFile(f);
  }

  return (
    <div style={{ marginTop: 12 }}>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        style={{ display: 'none' }}
        onChange={onFileChange}
        aria-hidden
      />
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => inputRef.current?.click()}
        aria-label="Import CSV or Excel file"
      >
        Import CSV File
      </button>
      <p>Ensure the file has header columns</p>
      
      {error && (
        <div style={{ marginTop: 8, padding: 8, backgroundColor: '#fee', color: '#c00', borderRadius: 4 }}>
          {error}
        </div>
      )}
      
      {fileName && (
        <div style={{ marginTop: 8 }}>
          <strong>Imported:</strong> {fileName} — <strong>{rows?.length ?? 0}</strong> rows
        </div>
      )}
    </div>
  );
}
