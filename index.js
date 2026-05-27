function fmt(n) {
    return parseFloat(n.toFixed(2)).toString();
}

function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// Walras
let products = [];
let coefficients = [];

function addProduct() {
    const n = products.length;
    const newProduct = { name: `Produs ${n + 1}`, termenLiber: 0, price: 1 };
    products.push(newProduct);

    for(let i = 0; i < n; i++) {
        coefficients[i].push(0);
    }

    coefficients.push(new Array(n + 1).fill(0));

    render();
}

function removeProduct(index) {
    products.splice(index, 1);
    coefficients.splice(index, 1);
    for(const row of coefficients) {
        row.splice(index, 1);
    }
    render();
}

function render() {
    const wrapper = document.getElementById("table-wrapper");
    const n = products.length;

    if(n === 0) {
        wrapper.innerHTML = "<p class='empty'>Niciun produs adăugat încă.</p>";
        document.getElementById("conclusion").innerHTML = "<p>Sistem echilibrat (evident).</p>";
        document.getElementById("planned-conclusion").innerHTML = "<p>Sistem echilibrat (evident).</p>";
        return;
    }

    let html = '<table><thead><tr>';
    html += '<th></th>';

    for(let j = 0; j < n; j++) {
        html += `
            <th>
                <input
                    class="name-input"
                    value="${escapeHtml(products[j].name)}"
                    oninput="updateName(${j}, this.value)"
                    title="Numele produsului"
                />
                <button class="delete-btn" onclick="removeProduct(${j})" title="Șterge produs">✕</button>
            </th>`;
    }
    html += '<th>Liber</th>';
    html += '<th>Preț</th>';
    html += '</tr></thead><tbody>';

    for(let i = 0; i < n; i++) {
        html += `<tr>`;
        html += `<td class="row-label">${escapeHtml(products[i].name)}</td>`;

        for(let j = 0; j < n; j++) {
            html += `
                <td>
                    <input
                        type="number"
                        class="coef-input"
                        value="${coefficients[j][i]}"
                        oninput="updateCoefficient(${i}, ${j}, this.value)"
                        step="any"
                    />
                </td>`;
        }

        html += `
                <td>
                    <input
                        type="number"
                        class="liber-input"
                        value="${products[i].termenLiber}"
                        oninput="updateLiber(${i}, this.value)"
                        min="0"
                        step="any"
                    />
                </td>`;

        html += `
                <td>
                    <input
                        type="number"
                        class="price-input"
                        value="${products[i].price}"
                        oninput="updatePrice(${i}, this.value)"
                        min="0"
                        step="any"
                    />
                </td>`;
        
        html += `</tr>`;
    }

    html += '</tbody></table>';
    wrapper.innerHTML = html;

    computeEquilibrium();
}

function updateName(index, value) {
    products[index].name = value;
    const rowLabels = document.querySelectorAll(".row-label");
    if(rowLabels[index]) rowLabels[index].textContent = value;
    computeEquilibrium();
}

function updatePrice(index, value) {
    products[index].price = parseFloat(value) || 0;
    computeEquilibrium();
}

function updateLiber(index, value) {
    products[index].termenLiber = parseFloat(value) || 0;
    computeEquilibrium();
}

function updateCoefficient(i, j, value) {
    coefficients[j][i] = parseFloat(value) || 0;
    computeEquilibrium();
}

addProduct();
addProduct();
products = [
    { name: "Pâine", termenLiber: 15, price: 3 },
    { name: "Prăjitură", termenLiber: 14, price: 1 }
];
coefficients = [
    [-20, 5],
    [3, -4]
];
render();


// Barone
function computeExcess(prices) {
    return coefficients.map((row, i) => {
        const dot = row.reduce((sum, a_ij, j) => sum + a_ij * prices[j], 0);
        return products[i].termenLiber + dot;
    });
}

function solveBarone(learningRate = 0.01, maxIter = 10_000, tolerance = 1e-8) {
    const n = products.length;
    if(n === 0) return null;

    let prices = products.map(p => Math.max(p.price, 0.01));

    for(let iter = 0; iter < maxIter; iter++) {
        const excess = computeExcess(prices);

        const maxExcess = Math.max(...excess.map(Math.abs));
        if(maxExcess < tolerance) {
            prices = prices.map(p => Math.round(p * 10000) / 10000);
            return prices;
        }

        prices = prices.map((p, i) => p + learningRate * excess[i]);
        prices = prices.map(p => Math.max(p, 1e-10));
    }

    prices = prices.map(p => Math.round(p));
    return prices;
}

function planPrices() {
    const n = products.length;
    const solvedBarnoe = solveBarone();
    for(let i = 0; i < n; i++) {
        products[i].price = solvedBarnoe[i];
    }
    render();
}

function computeEquilibrium() {
    const n = products.length;
    const prices = products.map(p => p.price);

    let lines = [];
    let walrasSum = 0;

    for(let i = 0; i < n; i++) {
        let excessRaw = 0;
        for(let j = 0; j < n; j++) {
            excessRaw += coefficients[i][j] * prices[j];
        }
        excessRaw += products[i].termenLiber;

        const excessWeighted = prices[i] * excessRaw;
        walrasSum += excessWeighted;

        lines.push(
            `<span class="product-name">${escapeHtml(products[i].name)}</span>: ` +
            `excesul de cerere ponderat = <strong>${fmt(excessWeighted)}</strong>`
        );
    }

    const conclusionEl = document.getElementById("conclusion");
    let html = '<ul>' + lines.map(l => `<li>${l}</li>`).join('') + '</ul>';

    const eps = 1e-2;
    if(Math.abs(walrasSum) < eps) {
        html += `<p class="ok">✓ Legea lui Walras este satisfăcută (suma = ${fmt(walrasSum)}).</p>`;
    } else {
        html += `<p class="error">✗ Legea lui Walras nu este satisfăcută (suma = ${fmt(walrasSum)} ≠ 0).</p>`;
    }

    conclusionEl.innerHTML = html;

    const conclusionPlEl = document.getElementById("planned-conclusion");
    let htmlPlanned = "<h3>Preturi optime pentru echilibru:</h3><ul>";
    let solvedBarone = solveBarone();
    for(let i = 0; i < n; i++) {
        htmlPlanned += `<li>"${products[i].name}" la ${solvedBarone[i]} ${solveBarone[i] === 1 ? "leu" : "lei"}.</li>`
    }
    htmlPlanned += "</ul>"
    htmlPlanned += `
                    <button 
                        class="btn"
                        onclick="planPrices()"
                    >
                        Inlocuieste preturile cu valori echilibrate
                    </button>`
    conclusionPlEl.innerHTML = htmlPlanned;   
}



// Input-Output
let ioProducts = [];
let ioCoefficients = [];
let ioDesiredOutput = [];

function addIOProduct() {
    const n = ioProducts.length;
    ioProducts.push({ name: `Produs ${n + 1}` });
    ioDesiredOutput.push(0);

    for(let i = 0; i < n; i++) ioCoefficients[i].push(0);
    ioCoefficients.push(new Array(n + 1).fill(0));

    renderIO();
}

function removeIOProduct(idx) {
    ioProducts.splice(idx, 1);
    ioDesiredOutput.splice(idx, 1);
    ioCoefficients.splice(idx, 1);
    for(const row of ioCoefficients) row.splice(idx, 1);
    renderIO();
}

function updateIOName(idx, val) {
    ioProducts[idx] = val;
    document.querySelectorAll(".io-row-label")[idx].textContent = val;
}

function updateIOCoef(i, j, val) {
    ioCoefficients[j][i] = parseFloat(val) || 0;
    computeIO();
}

function updateIODesired(i, val) {
    ioDesiredOutput[i] = parseFloat(val) || 0;
    computeIO();
}

function renderIO() {
    const container = document.getElementById("io-section");
    const n = ioProducts.length;

    let html = "";

    if(n === 0) {
        html += `<p class='empty'>Niciun produs adăugat.</p>`;
        container.innerHTML = html;
        return;
    }

    html += `<div id="io-table-wrapper"><table><thead><tr>`;
    html += `<th></th>`;

    for(let j = 0; j < n; j++) {
        html += `<th>
            <input class="name-input" value="${escapeHtml(ioProducts[j])}"
                oninput="updateIOName(${j}, this.value)"/>
            <button class="delete-btn" onclick="removeIOProduct(${j})" title="Șterge">✕</button>
        </th>`;
    }

    html += `<th class="liber-header">Cerere</th>`;
    html += `</tr></thead><tbody>`;

    for(let i = 0; i < n; i++) {
        html += `<tr>`;
        html += `<td class="row-label io-row-label">${escapeHtml(ioProducts[i])}</td>`;

        for(let j = 0; j < n; j++) {
            html += `<td><input type="number" class="coef-input"
                value="${ioCoefficients[j][i]}"
                oninput="updateIOCoef(${i}, ${j}, this.value)" step="any"/></td>`;
        }

        html += `<td><input type="number" class="liber-input"
            value="${ioDesiredOutput[i]}"
            oninput="updateIODesired(${i}, this.value)" step="any" min="0"/></td>`;
        html += `</tr>`;
    }

    html += `</tbody></table></div>`;
    html += `<div id="io-conclusion" class="conclusion"></div>`;
    container.innerHTML = html;

    computeIO();
}

function matInverse(M) {
    const n = M.length;
    const aug = M.map((row, i) => {
        const id = new Array(n).fill(0);
        id[i] = 1;
        return [...row, ...id];
    });

    for(let col = 0; col < n; col++) {
        let pivot = -1;
        for(let row = col; row < n; row++) {
            if(Math.abs(aug[row][col]) > 1e-12) { pivot = row; break; }
        }
        if(pivot === -1) return null;
        [aug[col], aug[pivot]] = [aug[pivot], aug[col]];
        const scale = aug[col][col];
        aug[col] = aug[col].map(v => v / scale);
        for(let row = 0; row < n; row++) {
            if(row === col) continue;
            const factor = aug[row][col];
            aug[row] = aug[row].map((v, k) => v - factor * aug[col][k]);
        }
    }
    return aug.map(row => row.slice(n));
}

function computeIO() {
    const el = document.getElementById("io-conclusion");
    if(!el) return;

    const n = ioProducts.length;

    const IminusA = ioCoefficients.map((row, i) =>
        row.map((a, j) => (i === j ? 1 : 0) - a)
    );

    const inv = matInverse(IminusA);
    if(!inv) {
        el.innerHTML = `<p class="error">✗ Matricea (I - A) este non-inversabila, sistemul este infezabil.</p>`;
        return;
    }

    const x = inv.map(row =>
        row.reduce((s, v, j) => s + v * ioDesiredOutput[j], 0)
    );

    const infeasible = x.some(v => v < -1e-9);

    let html = `<h3>Producție totală necesară (x = (I - A)⁻¹ · y):</h3><ul>`;
    for(let i = 0; i < n; i++) {
        const neg = x[i] < -1e-9;
        html += `<li><span class="product-name">${escapeHtml(ioProducts[i])}</span>: 
            <strong style="${neg ? 'color:var(--color-text-danger,#c53030)' : ''}">${fmt(x[i])}</strong> unități</li>`;
    }
    html += `</ul>`;

    if(infeasible) {
        html += `<p class="error">✗ Soluția conține valori negative. Sistemul este infezabil pentru cererea dată.</p>`;
    } else {
        html += `<p class="ok">✓ Sistem fezabil.</p>`;
    }

    el.innerHTML = html;
}


ioProducts = ["Electricitate", "Oțel", "Vehicule"];
ioCoefficients = [[0, 3, 10], [0.2, 0, 1], [0, 0, 0]];
ioDesiredOutput = [10, 20, 10];
renderIO();



// Programarea liniara
let lpResources = []; // inputuri: { name, stock, value }
let lpProducts = [];  // outputuri: { name }
let lpA = []; // lpA[i][j] = resurse i necesare per unitate produs j

function addLPResource() {
    const n = lpResources.length;
    lpResources.push({ name: `Resursă ${n + 1}`, stock: 100, value: 1 });
    lpA.push(new Array(lpProducts.length).fill(0));
    renderLP();
}

function addLPProduct() {
    const m = lpProducts.length;
    lpProducts.push({ name: `Produs ${m + 1}` });
    for(const row of lpA) row.push(0);
    renderLP();
}

function removeLPResource(i) {
    lpResources.splice(i, 1);
    lpA.splice(i, 1);
    renderLP();
}

function removeLPProduct(j) {
    lpProducts.splice(j, 1);
    for(const row of lpA) row.splice(j, 1);
    renderLP();
}

function updateLPResourceName(i, v) { lpResources[i].name  = v; document.querySelectorAll(".lp-row-label")[i].textContent = v; }
function updateLPProductName(j, v) { lpProducts[j].name   = v; renderLP(); }
function updateLPStock(i, v) { lpResources[i].stock = parseFloat(v) || 0; computeLP(); }
function updateLPValue(j, v) { lpProducts[j].value  = parseFloat(v) || 0; computeLP(); }
function updateLPCoef(i, j, v) { lpA[i][j] = parseFloat(v) || 0; computeLP(); }

function renderLP() {
    const container = document.getElementById("lp-section");
    const m = lpResources.length;
    const n = lpProducts.length;

    let html = `<div class="io-controls">
        <button class="btn" onclick="addLPResource()">+ Adaugă resursă</button>
        <button class="btn" onclick="addLPProduct()">+ Adaugă produs</button>
    </div>`;

    if(m === 0 || n === 0) {
        html += `<p class='empty'>Adaugă cel puțin o resursă și un produs.</p>`;
        container.innerHTML = html;
        return;
    }

    html += `<div id="lp-table-wrapper"><table><thead><tr>`;
    html += `<th title="Resurse \\ Produse"></th>`;
    for(let j = 0; j < n; j++) {
        html += `<th>
            <input class="name-input" value="${escapeHtml(lpProducts[j].name)}"
                oninput="updateLPProductName(${j}, this.value)"/>
            <button class="delete-btn" onclick="removeLPProduct(${j})" title="Șterge">✕</button>
        </th>`;
    }
    html += `<th>Stoc</th>`;
    html += `</tr></thead><tbody>`;

    for(let i = 0; i < m; i++) {
        html += `<tr>`;
        html += `<td class="row-label lp-row-label">${escapeHtml(lpResources[i].name)}
            <button class="delete-btn" onclick="removeLPResource(${i})" title="Șterge">✕</button>
        </td>`;
        for(let j = 0; j < n; j++) {
            html += `<td><input type="number" class="coef-input"
                value="${lpA[i][j]}"
                oninput="updateLPCoef(${i}, ${j}, this.value)" step="any"/></td>`;
        }
        html += `<td><input type="number" class="liber-input"
            value="${lpResources[i].stock}"
            oninput="updateLPStock(${i}, this.value)" step="any" min="0"/></td>`;
        html += `</tr>`;
    }

    html += `<tr><td class="row-label">Valoare</td>`;
    for(let j = 0; j < n; j++) {
        html += `<td><input type="number" class="price-input"
            value="${lpProducts[j].value ?? 1}"
            oninput="updateLPValue(${j}, this.value)" step="any"/></td>`;
    }
    html += `<td></td></tr>`;

    html += `</tbody></table></div>`;
    html += `<div id="lp-conclusion" class="conclusion"></div>`;
    container.innerHTML = html;

    computeLP();
}

function simplex(values, A, stock) {
    const m = A.length;
    const n = values.length;

    const T = [];
    for(let i = 0; i < m; i++) {
        const row = new Array(n + m + 1).fill(0);
        for(let j = 0; j < n; j++) row[j] = A[i][j];
        row[n + i] = 1;
        row[n + m] = stock[i];
        T.push(row);
    }
    const obj = new Array(n + m + 1).fill(0);
    for(let j = 0; j < n; j++) obj[j] = -values[j];
    T.push(obj);

    const basis = Array.from({ length: m }, (_, i) => n + i);

    const MAX_ITER = 10000;
    for(let iter = 0; iter < MAX_ITER; iter++) {
        let pivCol = -1, minVal = -1e-9;
        for(let j = 0; j < n + m; j++) {
            if(T[m][j] < minVal) { minVal = T[m][j]; pivCol = j; }
        }
        if(pivCol === -1) break; // optim

        let pivRow = -1, minRatio = Infinity;
        for(let i = 0; i < m; i++) {
            if(T[i][pivCol] > 1e-9) {
                const ratio = T[i][n + m] / T[i][pivCol];
                if(ratio < minRatio) { minRatio = ratio; pivRow = i; }
            }
        }
        if(pivRow === -1) return { unbounded: true };

        basis[pivRow] = pivCol;
        const piv = T[pivRow][pivCol];
        T[pivRow] = T[pivRow].map(v => v / piv);
        for(let i = 0; i <= m; i++) {
            if(i === pivRow) continue;
            const factor = T[i][pivCol];
            T[i] = T[i].map((v, k) => v - factor * T[pivRow][k]);
        }
    }

    const x = new Array(n + m).fill(0);
    for(let i = 0; i < m; i++) x[basis[i]] = T[i][n + m];

    return {
        bestProduction: x.slice(0, n),
        shadowPrices: Array.from({ length: m }, (_, i) => T[m][n + i])
    };
}

function computeLP() {
    const el = document.getElementById("lp-conclusion");
    if(!el) return;

    const m = lpResources.length;
    const n = lpProducts.length;
    if(m === 0 || n === 0) return;

    const primal = simplex(lpProducts.map(p => p.value ?? 1), lpA, lpResources.map(r => r.stock));

    if(primal.unbounded) {
        el.innerHTML = `<p class="error">✗ Problema primală este nemărginită, valoarea obiectivului crește la infinit.</p>`;
        return;
    }

    const bestProduction = primal.bestProduction;
    const shadowPrices = primal.shadowPrices;

    let html = `<h3>Producție optimă (soluție primală)</h3><ul>`;
    for(let j = 0; j < n; j++) {
        html += `<li>${escapeHtml(lpProducts[j].name)}: ${fmt(bestProduction[j])} unități</li>`;
    }
    html += `</ul>`;

    html += `<h3>Prețuri umbră (soluție duală):</h3><ul>`;
    for(let i = 0; i < m; i++) {
        html += `<li>${escapeHtml(lpResources[i].name)}: ${fmt(shadowPrices[i])}</li>`;
    }
    html += `</ul>`;

    el.innerHTML = html;
}


lpResources = [
    { name: "Mesteacăn", stock: 10 },
    { name: "Pin", stock: 15 }
];
lpProducts = [
    { name: "Butoaie", value: 5 },
    { name: "Dulapuri", value: 4 }
];
lpA = [
    [2, 1],
    [1, 3]
];
renderLP();