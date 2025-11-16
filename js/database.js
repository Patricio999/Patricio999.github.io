// js/database.js - Sistema unificado de base de datos
class StoreDatabase {
    constructor() {
        this.initializeData();
    }

    initializeData() {
        // Inicializar datos si no existen
        if (!localStorage.getItem('storeProducts')) {
            const defaultProducts = [
                { id: '001', name: 'Arroz 1kg', category: 'Abarrotes', price: 2.50, stock: 45, description: 'Arroz de alta calidad' },
                { id: '002', name: 'Aceite 1L', category: 'Abarrotes', price: 4.80, stock: 32, description: 'Aceite vegetal' },
                { id: '003', name: 'Leche 1L', category: 'Lácteos', price: 1.80, stock: 67, description: 'Leche entera' },
                { id: '004', name: 'Azúcar 1kg', category: 'Abarrotes', price: 1.20, stock: 5, description: 'Azúcar refinada' },
                { id: '005', name: 'Atún en Lata', category: 'Conservas', price: 2.80, stock: 0, description: 'Atún en conserva' },
                { id: '006', name: 'Jabón Líquido', category: 'Limpieza', price: 3.50, stock: 25, description: 'Jabón para ropa' },
                { id: '007', name: 'Coca-Cola 2L', category: 'Bebidas', price: 2.20, stock: 40, description: 'Refresco' },
                { id: '008', name: 'Manzanas kg', category: 'Frutas y Verduras', price: 1.80, stock: 15, description: 'Manzanas rojas' },
                { id: '009', name: 'Pasta Spaghetti', category: 'Abarrotes', price: 1.50, stock: 8, description: 'Pasta italiana' },
                { id: '010', name: 'Queso Fresco', category: 'Lácteos', price: 3.20, stock: 12, description: 'Queso fresco' }
            ];
            this.saveProducts(defaultProducts);
        }

        if (!localStorage.getItem('storeSales')) {
            this.saveSales([]);
        }

        if (!localStorage.getItem('storeBackups')) {
            this.saveBackups([]);
        }
    }

    // Productos
    getProducts() {
        return JSON.parse(localStorage.getItem('storeProducts') || '[]');
    }

    saveProducts(products) {
        localStorage.setItem('storeProducts', JSON.stringify(products));
        return products;
    }

    getProduct(id) {
        const products = this.getProducts();
        return products.find(product => product.id === id);
    }

    addProduct(product) {
        const products = this.getProducts();
        
        // Generar ID si no existe
        if (!product.id) {
            product.id = this.generateProductId();
        }
        
        products.push(product);
        return this.saveProducts(products);
    }

    updateProduct(id, updatedProduct) {
        const products = this.getProducts();
        const index = products.findIndex(product => product.id === id);
        
        if (index !== -1) {
            products[index] = { ...products[index], ...updatedProduct };
            return this.saveProducts(products);
        }
        return null;
    }

    deleteProduct(id) {
        const products = this.getProducts();
        const filteredProducts = products.filter(product => product.id !== id);
        return this.saveProducts(filteredProducts);
    }

    generateProductId() {
        const products = this.getProducts();
        if (products.length === 0) return '001';
        
        const lastId = Math.max(...products.map(p => {
            const num = parseInt(p.id);
            return isNaN(num) ? 0 : num;
        }));
        
        return (lastId + 1).toString().padStart(3, '0');
    }

    // Ventas
    getSales() {
        return JSON.parse(localStorage.getItem('storeSales') || '[]');
    }

    saveSales(sales) {
        localStorage.setItem('storeSales', JSON.stringify(sales));
        return sales;
    }

    addSale(sale) {
        const sales = this.getSales();
        sales.unshift(sale);
        return this.saveSales(sales);
    }

    // Backups
    getBackups() {
        return JSON.parse(localStorage.getItem('storeBackups') || '[]');
    }

    saveBackups(backups) {
        localStorage.setItem('storeBackups', JSON.stringify(backups));
        return backups;
    }

    addBackup(backup) {
        const backups = this.getBackups();
        backups.unshift(backup);
        return this.saveBackups(backups);
    }

    deleteBackup(backupId) {
        const backups = this.getBackups();
        const filteredBackups = backups.filter(backup => backup.id !== backupId);
        return this.saveBackups(filteredBackups);
    }

    // Estadísticas
    getInventoryStats() {
        const products = this.getProducts();
        
        return {
            totalProducts: products.length,
            availableProducts: products.filter(p => p.stock > 20).length,
            lowStockProducts: products.filter(p => p.stock > 0 && p.stock <= 20).length,
            outOfStockProducts: products.filter(p => p.stock === 0).length
        };
    }

    calculateTodaySales(sales) {
        const today = new Date().toDateString();
        return sales.filter(sale => 
            new Date(sale.date).toDateString() === today
        ).reduce((sum, sale) => sum + sale.total, 0);
    }

    calculateMonthRevenue(sales) {
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        
        return sales.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate.getMonth() === currentMonth && 
                   saleDate.getFullYear() === currentYear;
        }).reduce((sum, sale) => sum + sale.total, 0);
    }
}

// Crear instancia global
window.storeDB = new StoreDatabase();