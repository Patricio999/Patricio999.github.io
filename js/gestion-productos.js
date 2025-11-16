// js/gestion-productos.js - Sistema COMPLETO con Backups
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
    const modal = document.getElementById('productModal');
    const productForm = document.getElementById('productForm');
    const modalTitle = document.getElementById('modalTitle');
    const addProductBtn = document.getElementById('addProductBtn');
    const closeModalBtn = document.getElementById('closeModal');
    const cancelBtn = document.getElementById('cancelBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    const productsTableBody = document.getElementById('productsTableBody');
    const resetBtn = document.getElementById('resetBtn');
    const notification = document.getElementById('notification');
    
    // Elementos de estadísticas
    const totalProductsEl = document.getElementById('totalProducts');
    const availableProductsEl = document.getElementById('availableProducts');
    const lowStockProductsEl = document.getElementById('lowStockProducts');
    const outOfStockProductsEl = document.getElementById('outOfStockProducts');
    
    // Nuevas referencias para backups
    const saveBackupBtn = document.getElementById('saveBackupBtn');
    const manageBackupsBtn = document.getElementById('manageBackupsBtn');
    const closeBackupModalBtn = document.getElementById('closeBackupModal');
    const createBackupBtn = document.getElementById('createBackupBtn');
    const deleteAllBackupsBtn = document.getElementById('deleteAllBackupsBtn');
    
    // Variables de estado
    let currentProductId = null;
    let products = [];
    let backups = [];
    let allProducts = []; // Copia de todos los productos para búsquedas
    let filteredProducts = [];

    // Inicializar la aplicación
    init();
    
    // Configurar event listeners
    addProductBtn.addEventListener('click', openModal);
    closeModalBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    logoutBtn.addEventListener('click', logout);
    searchBtn.addEventListener('click', searchProducts);
    resetBtn.addEventListener('click', resetSearch);
    searchInput.addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
            searchProducts();
        }
    });
    
    // Nuevos event listeners para backups
    saveBackupBtn.addEventListener('click', createBackup);
    manageBackupsBtn.addEventListener('click', showBackupModal);
    closeBackupModalBtn.addEventListener('click', closeBackupModal);
    createBackupBtn.addEventListener('click', createNamedBackup);
    deleteAllBackupsBtn.addEventListener('click', deleteAllBackups);
    
    // Event delegation para botones de editar y eliminar
    productsTableBody.addEventListener('click', function(e) {
        if (e.target.closest('.edit-btn')) {
            const productId = e.target.closest('.edit-btn').dataset.id;
            editProduct(productId);
        }
        
        if (e.target.closest('.delete-btn')) {
            const productId = e.target.closest('.delete-btn').dataset.id;
            deleteProduct(productId);
        }
    });
    
    // Cerrar modales al hacer clic fuera del contenido
    window.addEventListener('click', function(event) {
        if (event.target === modal) {
            closeModal();
        }
        if (event.target === document.getElementById('backupModal')) {
            closeBackupModal();
        }
    });
    
    // Manejar envío del formulario
    productForm.addEventListener('submit', handleFormSubmit);

    /**
     * Inicializa la aplicación
     */
    function init() {
        loadProducts();
        loadBackups();
        updateStats();
        renderProducts();
    }
    
    /**
     * Carga los productos desde localStorage
     */
    function loadProducts() {
        products = window.storeDB.getProducts();
        allProducts = [...products]; // Guardar copia para búsquedas
        filteredProducts = [...products];
    }
    
    /**
     * Carga los backups desde localStorage
     */
    function loadBackups() {
        backups = window.storeDB.getBackups();
    }
    
    /**
     * Actualiza las estadísticas de productos
     */
    function updateStats() {
        const stats = window.storeDB.getInventoryStats();
        
        totalProductsEl.textContent = stats.totalProducts;
        availableProductsEl.textContent = stats.availableProducts;
        lowStockProductsEl.textContent = stats.lowStockProducts;
        outOfStockProductsEl.textContent = stats.outOfStockProducts;
    }
    
    /**
     * Renderiza los productos en la tabla
     */
    function renderProducts(productsToRender = filteredProducts) {
        productsTableBody.innerHTML = '';
        
        if (productsToRender.length === 0) {
            productsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-products">
                        <i class="fas fa-box-open"></i>
                        <p>No hay productos registrados</p>
                        <p><a href="#" id="addFirstProduct">Haz clic aquí para agregar el primer producto</a></p>
                    </td>
                </tr>
            `;
            
            document.getElementById('addFirstProduct').addEventListener('click', function(e) {
                e.preventDefault();
                openModal();
            });
            
            return;
        }
        
        productsToRender.forEach(product => {
            const status = getStockStatus(product.stock);
            const statusClass = getStatusClass(product.stock);
            
            const row = document.createElement('tr');
            row.innerHTML = `
                
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>$${product.price.toFixed(2)}</td>
                <td>${product.stock}</td>
                <td><span class="badge ${statusClass}">${status}</span></td>
                <td class="actions">
                    <button class="action-btn edit-btn" data-id="${product.id}"><i class="fas fa-edit"></i> Editar</button>
                    <button class="action-btn delete-btn" data-id="${product.id}"><i class="fas fa-trash"></i> Eliminar</button>
                </td>
            `;
            
            productsTableBody.appendChild(row);
        });
    }
    
    /**
     * Determina el estado del stock
     */
    function getStockStatus(stock) {
        if (stock > 20) return 'Disponible';
        if (stock > 0) return 'Stock bajo';
        return 'Agotado';
    }
    
    /**
     * Determina la clase CSS para el estado del stock
     */
    function getStatusClass(stock) {
        if (stock > 20) return 'badge-success';
        if (stock > 0) return 'badge-warning';
        return 'badge-danger';
    }
    
    /**
     * Abre el modal para agregar/editar producto
     */
    function openModal() {
        modal.style.display = 'flex';
        modalTitle.textContent = 'Agregar Nuevo Producto';
        currentProductId = null;
        document.getElementById('productId').value = '';
        productForm.reset();
        document.getElementById('productName').focus();
    }
    
    /**
     * Cierra el modal de producto
     */
    function closeModal() {
        modal.style.display = 'none';
    }
    
    /**
     * Edita un producto existente
     */
    function editProduct(id) {
        const product = products.find(p => p.id === id);
        if (!product) {
            showNotification('Producto no encontrado', 'error');
            return;
        }
        
        modal.style.display = 'flex';
        modalTitle.textContent = 'Editar Producto';
        currentProductId = id;
        
        document.getElementById('productId').value = product.id;
        document.getElementById('productName').value = product.name;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productStock').value = product.stock;
        document.getElementById('productDescription').value = product.description || '';
        
        document.getElementById('productName').focus();
    }
    
    /**
     * Elimina un producto
     */
    function deleteProduct(id) {
        const product = products.find(p => p.id === id);
        if (!product) return;
        
        if (confirm(`¿Estás seguro de que quieres eliminar el producto "${product.name}"? Esta acción no se puede deshacer.`)) {
            // Filtrar el producto a eliminar
            window.storeDB.deleteProduct(id);
            
            // Recargar productos
            loadProducts();
            
            // Volver a renderizar la tabla
            renderProducts();
            
            // Actualizar estadísticas
            updateStats();
            
            showNotification(`Producto "${product.name}" eliminado correctamente`, 'success');
        }
    }
    
    /**
     * Maneja el envío del formulario
     */
    function handleFormSubmit(e) {
        e.preventDefault();
        
        // Obtener valores del formulario
        const id = document.getElementById('productId').value || window.storeDB.generateProductId();
        const name = document.getElementById('productName').value.trim();
        const category = document.getElementById('productCategory').value;
        const price = parseFloat(document.getElementById('productPrice').value);
        const stock = parseInt(document.getElementById('productStock').value);
        const description = document.getElementById('productDescription').value.trim();
        
        // Validaciones básicas
        if (!name || !category || isNaN(price) || isNaN(stock)) {
            showNotification('Por favor, complete todos los campos obligatorios', 'error');
            return;
        }
        
        if (price < 0) {
            showNotification('El precio no puede ser negativo', 'error');
            return;
        }
        
        if (stock < 0) {
            showNotification('El stock no puede ser negativo', 'error');
            return;
        }
        
        const productData = {
            id,
            name,
            category,
            price,
            stock,
            description
        };
        
        if (currentProductId) {
            // Editar producto existente
            window.storeDB.updateProduct(currentProductId, productData);
            showNotification('Producto actualizado correctamente', 'success');
        } else {
            // Agregar nuevo producto
            window.storeDB.addProduct(productData);
            showNotification('Producto agregado correctamente', 'success');
        }
        
        // Recargar productos
        loadProducts();
        
        // Volver a renderizar la tabla
        renderProducts();
        
        // Actualizar estadísticas
        updateStats();
        
        // Cerrar modal
        closeModal();
    }
    
    /**
     * Busca productos según el término de búsqueda
     */
    function searchProducts() {
        const searchTerm = searchInput.value.toLowerCase().trim();
        
        if (!searchTerm) {
            // Si no hay término de búsqueda, mostrar todos los productos
            filteredProducts = [...allProducts];
            renderProducts();
            return;
        }
        
        filteredProducts = allProducts.filter(product => 
            product.name.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm) ||
            product.id.toLowerCase().includes(searchTerm)
        );
        
        if (filteredProducts.length === 0) {
            productsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-products">
                        <i class="fas fa-search"></i>
                        <p>No se encontraron productos que coincidan con "${searchTerm}"</p>
                    </td>
                </tr>
            `;
        } else {
            renderProducts();
        }
    }
    
    /**
     * Resetea la búsqueda
     */
    function resetSearch() {
        searchInput.value = '';
        filteredProducts = [...allProducts];
        renderProducts();
        searchInput.focus();
    }
    
    /**
     * Muestra una notificación
     */
    function showNotification(message, type = 'success') {
        notification.textContent = message;
        notification.className = `notification ${type} show`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
    
    /**
     * Crea un backup de los productos
     */
    function createBackup() {
        const backupName = prompt('Ingresa un nombre para el backup:');
        
        if (!backupName) {
            showNotification('El backup fue cancelado', 'warning');
            return;
        }
        
        const backupData = {
            id: Date.now().toString(),
            name: backupName,
            date: new Date().toISOString(),
            products: [...products]
        };
        
        window.storeDB.addBackup(backupData);
        loadBackups();
        
        showNotification(`Backup "${backupName}" creado correctamente`, 'success');
    }
    
    /**
     * Muestra el modal de gestión de backups
     */
    function showBackupModal() {
        const backupModal = document.getElementById('backupModal');
        const backupsList = document.getElementById('backupList');
        
        // Renderizar lista de backups
        if (backups.length === 0) {
            backupsList.innerHTML = `
                <div class="empty-backups">
                    <i class="fas fa-database"></i>
                    <p>No hay backups guardados</p>
                </div>
            `;
        } else {
            backupsList.innerHTML = backups.map(backup => `
                <div class="backup-item">
                    <div class="backup-info">
                        <div class="backup-name">${backup.name}</div>
                        <div class="backup-date">${new Date(backup.date).toLocaleString('es-ES')}</div>
                        <div class="backup-products">${backup.products.length} productos</div>
                    </div>
                    <div class="backup-item-actions">
                        <button class="action-btn edit-btn restore-btn" data-id="${backup.id}">
                            <i class="fas fa-undo"></i> Restaurar
                        </button>
                        <button class="action-btn delete-btn delete-backup-btn" data-id="${backup.id}">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    </div>
                </div>
            `).join('');
            
            // Agregar event listeners a los botones
            document.querySelectorAll('.restore-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const backupId = this.dataset.id;
                    restoreBackup(backupId);
                });
            });
            
            document.querySelectorAll('.delete-backup-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const backupId = this.dataset.id;
                    deleteBackup(backupId);
                });
            });
        }
        
        backupModal.style.display = 'flex';
    }
    
    /**
     * Cierra el modal de backups
     */
    function closeBackupModal() {
        document.getElementById('backupModal').style.display = 'none';
    }
    
    /**
     * Crea un backup con nombre
     */
    function createNamedBackup() {
        const backupName = prompt('Ingresa un nombre para el backup:');
        
        if (!backupName) {
            showNotification('Por favor, ingresa un nombre para el backup', 'error');
            return;
        }
        
        const backupData = {
            id: Date.now().toString(),
            name: backupName,
            date: new Date().toISOString(),
            products: [...products]
        };
        
        window.storeDB.addBackup(backupData);
        loadBackups();
        
        showNotification(`Backup "${backupName}" creado correctamente`, 'success');
        closeBackupModal();
    }
    
    /**
     * Restaura un backup
     */
    function restoreBackup(backupId) {
        const backup = backups.find(b => b.id === backupId);
        
        if (!backup) {
            showNotification('Backup no encontrado', 'error');
            return;
        }
        
        if (confirm(`¿Estás seguro de que quieres restaurar el backup "${backup.name}"? Esto reemplazará todos los productos actuales.`)) {
            // Restaurar productos desde el backup
            window.storeDB.saveProducts(backup.products);
            
            // Recargar productos
            loadProducts();
            
            // Volver a renderizar la tabla
            renderProducts();
            
            // Actualizar estadísticas
            updateStats();
            
            showNotification(`Backup "${backup.name}" restaurado correctamente`, 'success');
            closeBackupModal();
        }
    }
    
    /**
     * Elimina un backup
     */
    function deleteBackup(backupId) {
        const backup = backups.find(b => b.id === backupId);
        
        if (!backup) {
            showNotification('Backup no encontrado', 'error');
            return;
        }
        
        if (confirm(`¿Estás seguro de que quieres eliminar el backup "${backup.name}"?`)) {
            window.storeDB.deleteBackup(backupId);
            loadBackups();
            showBackupModal(); // Recargar la vista del modal
            showNotification(`Backup "${backup.name}" eliminado correctamente`, 'success');
        }
    }
    
    /**
     * Elimina todos los backups
     */
    function deleteAllBackups() {
        if (backups.length === 0) {
            showNotification('No hay backups para eliminar', 'warning');
            return;
        }
        
        if (confirm(`¿Estás seguro de que quieres eliminar todos los backups (${backups.length})? Esta acción no se puede deshacer.`)) {
            window.storeDB.saveBackups([]);
            loadBackups();
            closeBackupModal();
            showNotification('Todos los backups han sido eliminados', 'success');
        }
    }
});