// js/ventas.js - Sistema de Ventas Integrado con Gestión de Productos
document.addEventListener('DOMContentLoaded', function() {
    // Verificar autenticación
    if (!checkAuthentication()) return;
    
    // Inicializar base de datos
    if (typeof window.storeDB === 'undefined') {
        console.error('Error: La base de datos no está cargada');
        alert('Error: El sistema de base de datos no está disponible. Recarga la página.');
        return;
    }

    // Referencias a elementos del DOM
    const todaySalesEl = document.getElementById('todaySales');
    const weekSalesEl = document.getElementById('weekSales');
    const totalSalesEl = document.getElementById('totalSales');
    const productSearchEl = document.getElementById('productSearch');
    const searchProductBtn = document.getElementById('searchProductBtn');
    const saleProductsListEl = document.getElementById('saleProductsList');
    const saleTotalEl = document.getElementById('saleTotal');
    const paymentMethodEl = document.getElementById('paymentMethod');
    const completeSaleBtn = document.getElementById('completeSaleBtn');
    const salesTableBodyEl = document.getElementById('salesTableBody');
    const logoutBtn = document.getElementById('logoutBtn');
    const newSaleBtn = document.getElementById('newSaleBtn');
    const notification = document.getElementById('notification');
    
    // Variables de estado
    let currentSale = {
        products: [],
        total: 0,
        date: new Date()
    };
    
    let salesHistory = [];
    let availableProducts = [];
    
    // Inicializar la aplicación
    init();
    
    // Configurar event listeners
    // ELIMINAR ESTAS LÍNEAS VIEJAS:
    // searchProductBtn.addEventListener('click', searchProduct);
    // productSearchEl.addEventListener('keypress', function(e) {
    //     if (e.key === 'Enter') searchProduct();
    // });
    
    // AGREGAR ESTAS LÍNEAS NUEVAS:
    productSearchEl.addEventListener('input', handleRealTimeSearch);
    completeSaleBtn.addEventListener('click', completeSale);
    logoutBtn.addEventListener('click', logout);
    newSaleBtn.addEventListener('click', startNewSale);
    
    
    // Sincronizar productos cuando se hace focus en la búsqueda
    productSearchEl.addEventListener('focus', syncAvailableProducts);
    
    // Sincronizar periódicamente cada 30 segundos
    setInterval(syncAvailableProducts, 30000);
    
    /**
     * Inicializa la aplicación
     */
    function init() {
        loadSalesHistory();
        loadProducts();
        updateStats();
        renderSalesHistory();
        startNewSale();
    }
    
    /**
     * Carga el historial de ventas desde localStorage
     */
    function loadSalesHistory() {
        salesHistory = window.storeDB.getSales();
    }
    
    /**
     * Carga los productos disponibles desde localStorage
     */
    function loadProducts() {
        availableProducts = window.storeDB.getProducts();
        
        // Si no hay productos, mostrar advertencia
        if (availableProducts.length === 0) {
            showNotification('No hay productos disponibles. Agrega productos primero.', 'warning');
        }
    }
    
    /**
     * Sincroniza los productos disponibles con la base de datos actual
     */
    function syncAvailableProducts() {
        availableProducts = window.storeDB.getProducts();
        
        // Si hay productos en la venta actual, actualizar sus datos
        if (currentSale.products.length > 0) {
            currentSale.products.forEach(saleProduct => {
                const updatedProduct = availableProducts.find(p => p.id === saleProduct.id);
                if (updatedProduct) {
                    saleProduct.name = updatedProduct.name;
                    saleProduct.price = updatedProduct.price;
                }
            });
            renderCurrentSale();
        }
    }
    
    /**
     * Actualiza las estadísticas de ventas
     */
    function updateStats() {
        const today = new Date().toDateString();
        const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        
        // Calcular ventas de hoy
        const todaySales = salesHistory.filter(sale => 
            new Date(sale.date).toDateString() === today
        ).reduce((sum, sale) => sum + sale.total, 0);
        
        // Calcular ventas de la semana
        const weekSales = salesHistory.filter(sale => 
            new Date(sale.date) >= oneWeekAgo
        ).reduce((sum, sale) => sum + sale.total, 0);
        
        // Contar total de ventas
        const totalSalesCount = salesHistory.length;
        
        // Actualizar la interfaz
        todaySalesEl.textContent = `$${todaySales.toFixed(2)}`;
        weekSalesEl.textContent = `$${weekSales.toFixed(2)}`;
        totalSalesEl.textContent = totalSalesCount;
    }
    
     // =============================================
    // NUEVAS FUNCIONES DE BÚSQUEDA EN TIEMPO REAL
    // =============================================
    
    /**
     * Maneja la búsqueda en tiempo real
     */
    function handleRealTimeSearch() {
        const searchTerm = productSearchEl.value.toLowerCase().trim();
        
        // Limpiar timeout anterior
        clearTimeout(this.searchTimeout);
        
        // Si el campo está vacío, mostrar estado inicial
        if (!searchTerm) {
            renderCurrentSale();
            return;
        }
        
        // Esperar 300ms después de que el usuario deje de escribir
        this.searchTimeout = setTimeout(() => {
            if (searchTerm.length < 2) {
                // Mostrar mensaje si tiene menos de 2 caracteres
                showSearchHint();
                return;
            }
            
            performSearch(searchTerm);
        }, 300);
    }
    
    /**
     * Realiza la búsqueda de productos
     */
    function performSearch(searchTerm) {
        const foundProducts = availableProducts.filter(product =>
            product.name.toLowerCase().includes(searchTerm) ||
            (product.category && product.category.toLowerCase().includes(searchTerm)) ||
            product.id.toLowerCase().includes(searchTerm)
        );
        
        if (foundProducts.length === 0) {
            showNoResults();
            return;
        }
        
        // Mostrar resultados de búsqueda
        showSearchResults(foundProducts);
    }
    
    /**
     * Muestra sugerencia para escribir más caracteres
     */
    function showSearchHint() {
        saleProductsListEl.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-info-circle"></i>
                <p>Escribe al menos 2 caracteres para buscar</p>
            </div>
        `;
    }
    
    /**
     * Muestra mensaje de no resultados
     */
    function showNoResults() {
        saleProductsListEl.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-search"></i>
                <p>No se encontraron productos</p>
                <small>Intenta con otros términos de búsqueda</small>
            </div>
        `;
    }
    
    /**
     * Muestra los resultados de búsqueda
     */
    function showSearchResults(products) {
        const productList = products.map(product => {
            const stockClass = getStockClass(product.stock);
            return `
            <div class="product-search-result" onclick="window.ventasManager.selectProductForSale('${product.id}')">
                <div class="product-search-info">
                    <div>
                        <strong>${product.name}</strong>
                        <div class="product-details">
                            <span class="product-price">$${product.price.toFixed(2)}</span>
                            <span class="product-category">${product.category || 'Sin categoría'}</span>
                        </div>
                    </div>
                    <div class="product-stock-info">
                        <span class="stock-badge ${stockClass}">Stock: ${product.stock}</span>
                        <button class="btn btn-sm btn-add" onclick="event.stopPropagation(); window.ventasManager.selectProductForSale('${product.id}')">
                            <i class="fas fa-plus"></i> Agregar
                        </button>
                    </div>
                </div>
            </div>
            `;
        }).join('');
        
        saleProductsListEl.innerHTML = `
            <div class="search-results-container">
                <div class="search-results-header">
                    <h4>Resultados de búsqueda (${products.length})</h4>
                    <button class="btn btn-text" onclick="window.ventasManager.clearSearch()">
                        <i class="fas fa-times"></i> Cerrar
                    </button>
                </div>
                <div class="search-results-list">
                    ${productList}
                </div>
            </div>
        `;
    }
    
    // =============================================
    // FUNCIONES EXISTENTES - MANTENER COMO ESTÁN
    // =============================================
    
    /**
     * Determina la clase CSS para el stock
     */
    function getStockClass(stock) {
        if (stock > 20) return 'stock-ok';
        if (stock > 0) return 'stock-low';
        return 'stock-warning';
    }
    
    /**
     * Selecciona un producto para la venta
     */
    window.ventasManager = {
        selectProductForSale: function(productId) {
            const product = availableProducts.find(p => p.id === productId);
            if (product) {
                addProductToSaleWithStockCheck(product);
            }
        },
        
        clearProductSelection: function() {
            renderCurrentSale();
        },
        
        removeProductFromSale: function(productId) {
            removeProductFromSale(productId);
        },
        
        // NUEVAS FUNCIONES PARA BÚSQUEDA EN TIEMPO REAL
        clearSearch: function() {
            renderCurrentSale();
            productSearchEl.value = '';
            productSearchEl.focus();
        },
        
        // NUEVAS FUNCIONES PARA SELECTOR DE CANTIDAD
        decreaseQuantity: function() {
            const quantityInput = document.getElementById('quantityInput');
            const currentValue = parseInt(quantityInput.value) || 1;
            if (currentValue > 1) {
                quantityInput.value = currentValue - 1;
                quantityInput.dispatchEvent(new Event('input'));
            }
        },
        
        increaseQuantity: function(maxQuantity) {
            const quantityInput = document.getElementById('quantityInput');
            const currentValue = parseInt(quantityInput.value) || 1;
            if (currentValue < maxQuantity) {
                quantityInput.value = currentValue + 1;
                quantityInput.dispatchEvent(new Event('input'));
            }
        },
        
        validateQuantity: function(maxQuantity) {
            const quantityInput = document.getElementById('quantityInput');
            let value = parseInt(quantityInput.value) || 1;
            
            if (value < 1) value = 1;
            if (value > maxQuantity) value = maxQuantity;
            
            quantityInput.value = value;
            quantityInput.dispatchEvent(new Event('input'));
        },
        
        cancelQuantitySelection: function() {
            renderCurrentSale();
        },
        
        updateProductQuantity: function(productId) {
            const quantityInput = document.getElementById('quantityInput');
            const quantity = parseInt(quantityInput.value) || 1;
            
            const productIndex = currentSale.products.findIndex(p => p.id === productId);
            if (productIndex !== -1) {
                currentSale.products[productIndex].quantity = quantity;
                updateSaleTotal();
                renderCurrentSale();
                showNotification('Cantidad actualizada correctamente', 'success');
            }
        },
        
        confirmAddProduct: function(productId) {
            const quantityInput = document.getElementById('quantityInput');
            const quantity = parseInt(quantityInput.value) || 1;
            const product = availableProducts.find(p => p.id === productId);
            
            if (product) {
                // Verificar stock
                if (quantity > product.stock) {
                    showNotification(`No hay suficiente stock. Disponible: ${product.stock}`, 'error');
                    return;
                }
                
                // Agregar producto con la cantidad seleccionada
                currentSale.products.push({
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    quantity: quantity
                });
                
                updateSaleTotal();
                renderCurrentSale();
                showNotification(`"${product.name}" agregado a la venta (${quantity} unidades)`, 'success');
            }
        }
    };
    
    /**
     * Agrega producto a la venta con verificación de stock
     */
    function addProductToSaleWithStockCheck(product) {
        // Verificar stock
        if (product.stock <= 0) {
            showNotification(`"${product.name}" está agotado`, 'error');
            return;
        }
        
        addProductToSale(product);
    }
    
    // =============================================
    // FUNCIÓN MODIFICADA - CON SELECTOR DE CANTIDAD
    // =============================================
    
    /**
     * Agrega un producto a la venta actual CON SELECTOR DE CANTIDAD
     */
    function addProductToSale(product) {
        // Verificar stock actualizado
        const currentProduct = availableProducts.find(p => p.id === product.id);
        if (!currentProduct || currentProduct.stock <= 0) {
            showNotification(`"${product.name}" ya no está disponible`, 'error');
            return;
        }
        
        // Verificar si el producto ya está en la venta
        const existingProductIndex = currentSale.products.findIndex(p => p.id === product.id);
        
        if (existingProductIndex !== -1) {
            // Si ya existe, preguntar si quiere modificar cantidad
            showQuantitySelector(product, true);
        } else {
            // Si es nuevo, mostrar selector de cantidad
            showQuantitySelector(product, false);
        }
    }
    
    /**
     * Muestra un selector de cantidad para el producto
     */
    function showQuantitySelector(product, isExistingProduct = false) {
        const currentQuantity = isExistingProduct ? 
            currentSale.products.find(p => p.id === product.id).quantity : 0;
        
        const maxQuantity = product.stock;
        
        saleProductsListEl.innerHTML = `
            <div class="quantity-selector-container">
                <div class="quantity-selector-header">
                    <h4>Seleccionar cantidad</h4>
                    <button class="btn btn-text" onclick="window.ventasManager.cancelQuantitySelection()">
                        <i class="fas fa-times"></i> Cancelar
                    </button>
                </div>
                
                <div class="product-quantity-info">
                    <div class="product-name">${product.name}</div>
                    <div class="product-price">$${product.price.toFixed(2)} c/u</div>
                    <div class="stock-info">Stock disponible: ${maxQuantity}</div>
                </div>
                
                <div class="quantity-controls">
                    <div class="quantity-input-group">
                        <label for="quantityInput">Cantidad:</label>
                        <div class="quantity-stepper">
                            <button type="button" class="quantity-btn" onclick="window.ventasManager.decreaseQuantity()">
                                <i class="fas fa-minus"></i>
                            </button>
                            <input type="number" 
                                   id="quantityInput" 
                                   value="${isExistingProduct ? currentQuantity : 1}" 
                                   min="1" 
                                   max="${maxQuantity}"
                                   onchange="window.ventasManager.validateQuantity(${maxQuantity})">
                            <button type="button" class="quantity-btn" onclick="window.ventasManager.increaseQuantity(${maxQuantity})">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="quantity-preview">
                        <div class="preview-total">
                            Total: $<span id="quantityPreviewTotal">${(product.price * (isExistingProduct ? currentQuantity : 1)).toFixed(2)}</span>
                        </div>
                    </div>
                    
                    <div class="quantity-actions">
                        ${isExistingProduct ? `
                            <button class="btn btn-warning" onclick="window.ventasManager.updateProductQuantity('${product.id}')">
                                <i class="fas fa-sync-alt"></i> Actualizar
                            </button>
                            <button class="btn btn-danger" onclick="window.ventasManager.removeProductFromSale('${product.id}')">
                                <i class="fas fa-trash"></i> Eliminar
                            </button>
                        ` : `
                            <button class="btn btn-success" onclick="window.ventasManager.confirmAddProduct('${product.id}')">
                                <i class="fas fa-check"></i> Agregar
                            </button>
                        `}
                    </div>
                </div>
            </div>
        `;
        
        // Actualizar preview cuando cambia la cantidad
        document.getElementById('quantityInput').addEventListener('input', function() {
            updateQuantityPreview(product.price);
        });
    }
    
    /**
     * Actualiza el preview del total al cambiar cantidad
     */
    function updateQuantityPreview(price) {
        const quantityInput = document.getElementById('quantityInput');
        const previewTotal = document.getElementById('quantityPreviewTotal');
        const quantity = parseInt(quantityInput.value) || 1;
        
        previewTotal.textContent = (price * quantity).toFixed(2);
    }
    
    // =============================================
    // FUNCIONES EXISTENTES - MANTENER SIN CAMBIOS
    // =============================================
    
    /**
     * Actualiza el total de la venta
     */
    function updateSaleTotal() {
        currentSale.total = currentSale.products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
    }
    
    /**
     * Renderiza la venta actual
     */
    function renderCurrentSale() {
        if (currentSale.products.length === 0) {
            saleProductsListEl.innerHTML = `
                <div class="empty-cart">
                    <i class="fas fa-cart-plus"></i>
                    <p>Agrega productos a la venta</p>
                </div>
            `;
        } else {
            saleProductsListEl.innerHTML = currentSale.products.map(product => `
                <div class="sale-product-item">
                    <div>
                        <strong>${product.name}</strong><br>
                        <small>$${product.price.toFixed(2)} x ${product.quantity}</small>
                    </div>
                    <div>
                        <strong>$${(product.price * product.quantity).toFixed(2)}</strong>
                        <button onclick="window.ventasManager.removeProductFromSale('${product.id}')" 
                                style="margin-left: 10px; color: #e74c3c; border: none; background: none; cursor: pointer; padding: 5px;">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            `).join('');
        }
        
        saleTotalEl.textContent = currentSale.total.toFixed(2);
    }
    
    /**
     * Elimina un producto de la venta actual
     */
    function removeProductFromSale(productId) {
        currentSale.products = currentSale.products.filter(p => p.id !== productId);
        updateSaleTotal();
        renderCurrentSale();
        showNotification('Producto eliminado de la venta', 'info');
    }
    
    /**
     * Completa la venta actual
     */
    function completeSale() {
        if (currentSale.products.length === 0) {
            showNotification('Agrega productos a la venta antes de completarla', 'warning');
            return;
        }
        
        // Verificar stock una última vez antes de completar la venta
        for (const saleProduct of currentSale.products) {
            const availableProduct = availableProducts.find(p => p.id === saleProduct.id);
            if (!availableProduct || availableProduct.stock < saleProduct.quantity) {
                showNotification(`Stock insuficiente para "${saleProduct.name}". Venta cancelada.`, 'error');
                return;
            }
        }
        
        // Crear objeto de venta
        const sale = {
            id: 'V' + Date.now().toString().slice(-6),
            date: new Date().toISOString(),
            products: currentSale.products.map(p => ({ ...p })),
            total: currentSale.total,
            paymentMethod: paymentMethodEl.value,
            status: 'completada'
        };
        
        // Agregar al historial
        window.storeDB.addSale(sale);
        salesHistory.unshift(sale);
        
        // Actualizar stock de productos
        updateProductStock(sale.products);
        
        showNotification(`Venta ${sale.id} completada - $${sale.total.toFixed(2)}`, 'success');
        
        // Actualizar estadísticas e historial
        updateStats();
        renderSalesHistory();
        
        // Reiniciar venta actual
        startNewSale();
    }
    
    /**
     * Actualiza el stock de productos después de una venta
     */
    function updateProductStock(soldProducts) {
        soldProducts.forEach(soldProduct => {
            const productIndex = availableProducts.findIndex(p => p.id === soldProduct.id);
            if (productIndex !== -1) {
                availableProducts[productIndex].stock -= soldProduct.quantity;
                if (availableProducts[productIndex].stock < 0) {
                    availableProducts[productIndex].stock = 0;
                }
                
                // Actualizar en la base de datos
                window.storeDB.updateProduct(
                    soldProduct.id, 
                    availableProducts[productIndex]
                );
            }
        });
        
        // Recargar productos actualizados
        loadProducts();
        
        showNotification('Stock actualizado correctamente', 'success');
    }
    
    /**
     * Inicia una nueva venta
     */
    function startNewSale() {
        currentSale = {
            products: [],
            total: 0,
            date: new Date()
        };
        renderCurrentSale();
        paymentMethodEl.value = 'efectivo';
        productSearchEl.value = '';
        productSearchEl.focus();
    }
    
    /**
     * Renderiza el historial de ventas
     */
    function renderSalesHistory() {
        if (salesHistory.length === 0) {
            salesTableBodyEl.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 20px;">
                        No hay ventas registradas
                    </td>
                </tr>
            `;
            return;
        }
        
        // Mostrar solo las últimas 10 ventas
        const recentSales = salesHistory.slice(0, 10);
        
        salesTableBodyEl.innerHTML = recentSales.map(sale => `
            <tr>
                <td><strong>${sale.id}</strong></td>
                <td>${new Date(sale.date).toLocaleDateString('es-ES', { 
                    year: 'numeric', 
                    month: 'short', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                })}</td>
                <td>${sale.products.length} producto${sale.products.length !== 1 ? 's' : ''}</td>
                <td><strong>$${sale.total.toFixed(2)}</strong></td>
                <td><span class="badge badge-success">${sale.status}</span></td>
            </tr>
        `).join('');
    }
    
    /**
     * Muestra una notificación
     */
    function showNotification(message, type = 'info') {
        // Mapear tipos a clases CSS
        const typeClass = type === 'error' ? 'error' : 
                         type === 'warning' ? 'warning' : 
                         type === 'success' ? 'success' : 'info';
        
        notification.textContent = message;
        notification.className = `notification ${typeClass} show`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
});