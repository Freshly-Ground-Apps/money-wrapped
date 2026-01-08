import React, { useState } from 'react';
import Summary from './components/Summary';
import Importer from './components/Importer';
import { Transaction } from './moneyWrapped.utils';

export default function App() {
    const [rows, setRows] = useState<Transaction[] | null>(null);

    return (
        <div style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
            <h1>Money Wrapped</h1>

            {rows && rows.length > 0 && <Summary title="App Summary" data={rows} />}
            {!rows && <div
                className="summary-area glass-panel"
                style={{
                    width: '100%', maxWidth: 720,
                    height: 400,
                    marginTop: 24,
                    padding: 24,
                    boxSizing: 'border-box',
                    textAlign: 'center',
                    display: 'flex', alignSelf: 'center',
                }}
            >
                <section className="glass-card">
                    <h2>Analyse your finances</h2>
                    <p>Upload your statement to get started.</p>


                    <Importer onRows={setRows} />
                </section>

            </div>}
        </div>
    );
}
