// js/inventario.js - Sistema de Gestión de Inventario con Base de Datos Unificada

class InventoryManager {
    constructor() {
        this.filteredProducts = [];
        this.currentPage = 1;
        this.productsPerPage = 10;
        this.currentSort = { field: 'name', direction: 'asc' };
        this.currentView = 'table';
        this.currentFilters = {};
        
        this.init();
    }

    init() {
        this.loadProducts();
        this.setupEventListeners();
        this.applyFilters(); // Aplicar filtros iniciales
        this.updateSummary();
    }

    loadProducts() {
        // Usar la base de datos unificada
        this.products = window.storeDB.getProducts();
        this.filteredProducts = [...this.products];
        console.log('Productos cargados:', this.products.length);
    }

    setupEventListeners() {
        // Navegación
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());

        // Filtros
        document.getElementById('applyFilters').addEventListener('click', () => this.applyFilters());
        document.getElementById('clearFilters').addEventListener('click', () => this.clearFilters());
        document.getElementById('searchBtn').addEventListener('click', () => this.applyFilters());
        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.applyFilters();
        });

        // Vistas
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchView(e.target.closest('.view-btn').dataset.view));
        });

        // Ordenamiento
        document.querySelectorAll('th[data-sort]').forEach(th => {
            th.addEventListener('click', () => this.sortProducts(th.dataset.sort));
        });

        // Exportación
        document.getElementById('exportBtn').addEventListener('click', () => this.exportData());
        document.getElementById('printBtn').addEventListener('click', () => this.printInventory());

        // Paginación
        document.getElementById('prevPage').addEventListener('click', () => this.previousPage());
        document.getElementById('nextPage').addEventListener('click', () => this.nextPage());

        // Modal
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('productModal')) {
                this.closeModal();
            }
        });

        // Actualizar datos cuando la página gana foco (por si se modificaron en otra pestaña)
        window.addEventListener('focus', () => {
            this.loadProducts();
            this.applyFilters(); // Re-aplicar filtros con datos actualizados
        });
    }

    applyFilters() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
        const category = document.getElementById('categoryFilter').value;
        const stockFilter = document.getElementById('stockFilter').value;
        const minPrice = document.getElementById('minPrice').value;
        const maxPrice = document.getElementById('maxPrice').value;

        this.currentFilters = { searchTerm, category, stockFilter, minPrice, maxPrice };
        
        this.filteredProducts = this.products.filter(product => {
            // Filtro de búsqueda
            if (searchTerm && !this.matchesSearch(product, searchTerm)) {
                return false;
            }

            // Filtro de categoría
            if (category && product.category !== category) {
                return false;
            }

            // Filtro de stock
            if (stockFilter && !this.matchesStockFilter(product, stockFilter)) {
                return false;
            }

            // Filtro de precio
            if (minPrice && product.price < parseFloat(minPrice)) {
                return false;
            }
            if (maxPrice && product.price > parseFloat(maxPrice)) {
                return false;
            }

            return true;
        });

        this.currentPage = 1;
        this.renderProducts();
        this.updateResultsCount();
    }

    matchesSearch(product, searchTerm) {
        return product.name.toLowerCase().includes(searchTerm) ||
               product.category.toLowerCase().includes(searchTerm) ||
               product.id.toLowerCase().includes(searchTerm) ||
               (product.description && product.description.toLowerCase().includes(searchTerm));
    }

    matchesStockFilter(product, stockFilter) {
        switch(stockFilter) {
            case 'disponible':
                return product.stock > 20;
            case 'bajo':
                return product.stock > 0 && product.stock <= 20;
            case 'agotado':
                return product.stock === 0;
            default:
                return true;
        }
    }

    clearFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('categoryFilter').value = '';
        document.getElementById('stockFilter').value = '';
        document.getElementById('minPrice').value = '';
        document.getElementById('maxPrice').value = '';
        
        this.currentFilters = {};
        this.filteredProducts = [...this.products];
        this.currentPage = 1;
        this.renderProducts();
        this.updateResultsCount();
    }

    sortProducts(field) {
        if (this.currentSort.field === field) {
            this.currentSort.direction = this.currentSort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            this.currentSort.field = field;
            this.currentSort.direction = 'asc';
        }

        this.filteredProducts.sort((a, b) => {
            let aValue = a[field];
            let bValue = b[field];

            if (field === 'price' || field === 'stock') {
                aValue = parseFloat(aValue);
                bValue = parseFloat(bValue);
            } else {
                aValue = String(aValue).toLowerCase();
                bValue = String(bValue).toLowerCase();
            }

            if (this.currentSort.direction === 'asc') {
                return aValue > bValue ? 1 : -1;
            } else {
                return aValue < bValue ? 1 : -1;
            }
        });

        this.renderProducts();
        this.updateSortIndicators();
    }

    updateSortIndicators() {
        document.querySelectorAll('th[data-sort]').forEach(th => {
            const icon = th.querySelector('i');
            if (th.dataset.sort === this.currentSort.field) {
                icon.className = this.currentSort.direction === 'asc' ? 
                    'fas fa-sort-up' : 'fas fa-sort-down';
            } else {
                icon.className = 'fas fa-sort';
            }
        });
    }

    switchView(view) {
        this.currentView = view;
        
        // Actualizar botones activos
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === view);
        });
        
        // Mostrar vista activa
        document.querySelectorAll('.view-content').forEach(content => {
            content.classList.toggle('active', content.id === view + 'View');
        });
        
        this.renderProducts();
    }

    renderProducts() {
        const startIndex = (this.currentPage - 1) * this.productsPerPage;
        const endIndex = startIndex + this.productsPerPage;
        const productsToShow = this.filteredProducts.slice(startIndex, endIndex);

        if (this.currentView === 'table') {
            this.renderTableView(productsToShow);
        } else {
            this.renderGridView(productsToShow);
        }

        this.updatePagination();
    }

    renderTableView(products) {
        const tbody = document.getElementById('inventoryTableBody');
        
        if (products.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 40px; color: #6c757d;">
                        <i class="fas fa-search" style="font-size: 3em; margin-bottom: 10px; color: #bdc3c7;"></i>
                        <p>No se encontraron productos</p>
                        <p>Intenta con otros filtros de búsqueda</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = products.map(product => {
            const status = this.getStockStatus(product.stock);
            const statusClass = this.getStatusClass(product.stock);
            
            return `
                <tr>
                    <td><strong>${product.id}</strong></td>
                    <td>
                        <div style="font-weight: 600;">${product.name}</div>
                        ${product.description ? `<small style="color: #6c757d;">${product.description}</small>` : ''}
                    </td>
                    <td>${product.category}</td>
                    <td>$${product.price.toFixed(2)}</td>
                    <td>
                        <span style="font-weight: 600; color: ${this.getStockColor(product.stock)}">
                            ${product.stock}
                        </span>
                    </td>
                    <td><span class="badge ${statusClass}">${status}</span></td>
                    <td>
                        <button class="btn btn-info btn-sm" onclick="window.inventoryManager.showProductDetails('${product.id}')">
                            <i class="fas fa-eye"></i> Ver
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderGridView(products) {
        const grid = document.getElementById('productsGrid');
        
        if (products.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #6c757d;">
                    <i class="fas fa-search" style="font-size: 3em; margin-bottom: 10px; color: #bdc3c7;"></i>
                    <p>No se encontraron productos</p>
                    <p>Intenta con otros filtros de búsqueda</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = products.map(product => {
            const status = this.getStockStatus(product.stock);
            const statusClass = this.getStatusClass(product.stock);
            
            return `
                <div class="product-card" onclick="window.inventoryManager.showProductDetails('${product.id}')">
                    <div class="product-header">
                        <div class="product-id">${product.id}</div>
                        <span class="product-status ${statusClass.replace('badge-', 'status-')}">
                            ${status}
                        </span>
                    </div>
                    <div class="product-name">${product.name}</div>
                    <div class="product-category">${product.category}</div>
                    ${product.description ? `<div style="color: #6c757d; font-size: 0.9rem; margin-bottom: 15px;">${product.description}</div>` : ''}
                    <div class="product-details">
                        <div class="detail-item">
                            <span class="detail-label">Precio</span>
                            <span class="detail-value">$${product.price.toFixed(2)}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Stock</span>
                            <span class="detail-value" style="color: ${this.getStockColor(product.stock)}">
                                ${product.stock} unidades
                            </span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    getStockStatus(stock) {
        if (stock > 20) return 'Disponible';
        if (stock > 0) return 'Stock bajo';
        return 'Agotado';
    }

    getStatusClass(stock) {
        if (stock > 20) return 'badge-success';
        if (stock > 0) return 'badge-warning';
        return 'badge-danger';
    }

    getStockColor(stock) {
        if (stock > 20) return '#27ae60';
        if (stock > 0) return '#f39c12';
        return '#e74c3c';
    }

    updatePagination() {
        const totalPages = Math.ceil(this.filteredProducts.length / this.productsPerPage);
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        const pageNumbers = document.getElementById('pageNumbers');

        prevBtn.disabled = this.currentPage === 1;
        nextBtn.disabled = this.currentPage === totalPages || totalPages === 0;

        // Generar números de página
        let pagesHtml = '';
        const maxPages = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxPages / 2));
        let endPage = Math.min(totalPages, startPage + maxPages - 1);
        
        if (endPage - startPage + 1 < maxPages) {
            startPage = Math.max(1, endPage - maxPages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pagesHtml += `
                <button class="page-number ${i === this.currentPage ? 'active' : ''}" 
                        onclick="window.inventoryManager.goToPage(${i})">
                    ${i}
                </button>
            `;
        }
        pageNumbers.innerHTML = pagesHtml;
    }

    goToPage(page) {
        this.currentPage = page;
        this.renderProducts();
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.renderProducts();
        }
    }

    nextPage() {
        const totalPages = Math.ceil(this.filteredProducts.length / this.productsPerPage);
        if (this.currentPage < totalPages) {
            this.currentPage++;
            this.renderProducts();
        }
    }

    showProductDetails(productId) {
        const product = window.storeDB.getProduct(productId);
        if (!product) {
            this.showNotification('Producto no encontrado', 'error');
            return;
        }

        const modal = document.getElementById('productModal');
        const details = document.getElementById('productDetails');

        details.innerHTML = `
            <div style="margin-bottom: 20px;">
                <h3 style="color: var(--secondary); margin-bottom: 10px;">${product.name}</h3>
                <div style="display: flex; gap: 15px; margin-bottom: 15px; flex-wrap: wrap;">
                    <span class="badge ${this.getStatusClass(product.stock)}">${this.getStockStatus(product.stock)}</span>
                    <span style="background: #e9ecef; padding: 2px 8px; border-radius: 12px; font-size: 0.8rem;">
                        ID: ${product.id}
                    </span>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                <div>
                    <strong>Categoría:</strong><br>
                    ${product.category}
                </div>
                <div>
                    <strong>Precio:</strong><br>
                    $${product.price.toFixed(2)}
                </div>
                <div>
                    <strong>Stock actual:</strong><br>
                    <span style="color: ${this.getStockColor(product.stock)}; font-weight: 600;">
                        ${product.stock} unidades
                    </span>
                </div>
                <div>
                    <strong>Valor en inventario:</strong><br>
                    $${(product.price * product.stock).toFixed(2)}
                </div>
            </div>

            ${product.description ? `
                <div style="margin-bottom: 20px;">
                    <strong>Descripción:</strong><br>
                    ${product.description}
                </div>
            ` : ''}

            <div style="border-top: 1px solid var(--border); padding-top: 15px;">
                <small style="color: #6c757d;">
                    Última actualización: ${new Date().toLocaleDateString('es-ES')}
                </small>
            </div>
        `;

        modal.style.display = 'flex';
    }

    closeModal() {
        document.getElementById('productModal').style.display = 'none';
    }

    updateSummary() {
        const stats = window.storeDB.getInventoryStats();
        
        document.getElementById('totalProducts').textContent = stats.totalProducts;
        document.getElementById('availableProducts').textContent = stats.availableProducts;
        document.getElementById('lowStockProducts').textContent = stats.lowStockProducts;
        document.getElementById('outOfStockProducts').textContent = stats.outOfStockProducts;
    }

    updateResultsCount() {
        document.getElementById('resultsCount').textContent = this.filteredProducts.length;
    }

    exportData() {
        const data = this.filteredProducts.map(product => ({
            ID: product.id,
            Producto: product.name,
            Categoría: product.category,
            Precio: `$${product.price.toFixed(2)}`,
            Stock: product.stock,
            Estado: this.getStockStatus(product.stock),
            Descripción: product.description || ''
        }));

        const csv = this.convertToCSV(data);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', `inventario_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        this.showNotification('Datos exportados correctamente', 'success');
    }

    convertToCSV(data) {
        if (data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csv = [
            headers.join(','),
            ...data.map(row => headers.map(header => `"${row[header]}"`).join(','))
        ].join('\n');
        
        return csv;
    }

    printInventory() {
        const printWindow = window.open('', '_blank');
        const productsToPrint = this.filteredProducts.length > 0 ? this.filteredProducts : this.products;
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Reporte de Inventario</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    h1 { color: #2c3e50; text-align: center; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                    th { background-color: #f8f9fa; }
                    .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 20px 0; }
                    .summary-item { text-align: center; padding: 10px; border: 1px solid #ddd; }
                </style>
            </head>
            <body>
                <h1>Reporte de Inventario</h1>
                <div class="summary">
                    <div class="summary-item">Total: ${this.products.length}</div>
                    <div class="summary-item">Disponibles: ${this.products.filter(p => p.stock > 20).length}</div>
                    <div class="summary-item">Stock Bajo: ${this.products.filter(p => p.stock > 0 && p.stock <= 20).length}</div>
                    <div class="summary-item">Agotados: ${this.products.filter(p => p.stock === 0).length}</div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Producto</th>
                            <th>Categoría</th>
                            <th>Precio</th>
                            <th>Stock</th>
                            <th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${productsToPrint.map(product => `
                            <tr>
                                <td>${product.id}</td>
                                <td>${product.name}</td>
                                <td>${product.category}</td>
                                <td>$${product.price.toFixed(2)}</td>
                                <td>${product.stock}</td>
                                <td>${this.getStockStatus(product.stock)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <p style="margin-top: 20px; text-align: center; color: #6c757d;">
                    Generado el ${new Date().toLocaleString('es-ES')}
                </p>
            </body>
            </html>
        `);
        
        printWindow.document.close();
        printWindow.print();
    }

    logout() {
        if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
            window.location.href = 'index.html';
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type} show`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
}

// Inicializar el sistema de inventario cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    // Verificar que la base de datos esté cargada
    if (typeof window.storeDB === 'undefined') {
        console.error('Error: La base de datos no está cargada');
        alert('Error: El sistema de base de datos no está disponible. Recarga la página.');
        return;
    }
    
    window.inventoryManager = new InventoryManager();
    console.log('Sistema de inventario inicializado correctamente');
});