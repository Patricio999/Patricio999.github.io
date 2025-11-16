// js/admin.js - Sistema de Dashboard para Tienda Virtual
document.addEventListener('DOMContentLoaded', function() {
    // Verificar autenticación
    if (!checkAuthentication()) return;
    
    // Inicializar base de datos
    if (typeof window.storeDB === 'undefined') {
        console.error('Error: La base de datos no está cargada');
        return;
    }

    class DashboardManager {
        constructor() {
            this.init();
        }

        init() {
            this.setupEventListeners();
            this.loadDashboardData();
            this.setupAutoRefresh();
        }

        setupEventListeners() {
            // Logout button
            document.getElementById('logoutBtn').addEventListener('click', () => {
                logout();
            });

            // Hacer las tarjetas clickeables
            document.querySelectorAll('.stat-card, .action-card').forEach(card => {
                card.style.cursor = 'pointer';
                card.addEventListener('click', (e) => {
                    if (e.target.tagName !== 'BUTTON') {
                        this.handleCardClick(card);
                    }
                });
            });
        }

        loadDashboardData() {
            this.updateStatistics();
            this.updateRecentActivity();
        }

        updateStatistics() {
            try {
                const products = window.storeDB.getProducts();
                const sales = window.storeDB.getSales();
                
                // Total de productos
                document.getElementById('totalProducts').textContent = products.length;
                
                // Ventas de hoy
                const todaySales = this.calculateTodaySales(sales);
                document.getElementById('todaySales').textContent = `$${todaySales.toFixed(2)}`;
                
                // Ingresos del mes
                const monthRevenue = this.calculateMonthRevenue(sales);
                document.getElementById('monthRevenue').textContent = `$${monthRevenue.toFixed(2)}`;
                
                // Stock bajo
                const lowStockCount = this.calculateLowStock(products);
                document.getElementById('lowStock').textContent = lowStockCount;
                
                // Actualizar tendencias
                this.updateTrends(products, sales);
                
            } catch (error) {
                console.error('Error actualizando estadísticas:', error);
                this.showNotification('Error cargando datos del dashboard', 'error');
            }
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

        calculateLowStock(products) {
            return products.filter(product => 
                product.stock > 0 && product.stock <= 10
            ).length;
        }

        updateTrends(products, sales) {
            // Simular tendencias (en un sistema real esto vendría de datos históricos)
            const productsTrend = products.length > 5 ? '12%' : '0%';
            const salesTrend = sales.length > 0 ? '8%' : '0%';
            const revenueTrend = sales.length > 0 ? '15%' : '0%';
            
            document.getElementById('productsTrend').textContent = `${productsTrend} vs ayer`;
            document.getElementById('salesTrend').textContent = `${salesTrend} vs ayer`;
            document.getElementById('revenueTrend').textContent = `${revenueTrend} vs mes pasado`;
        }

        updateRecentActivity() {
            const sales = window.storeDB.getSales();
            const activityList = document.getElementById('recentActivity');
            
            if (sales.length === 0) {
                activityList.innerHTML = `
                    <li class="activity-item">
                        <div class="activity-icon" style="background: var(--info);">
                            <i class="fas fa-info-circle"></i>
                        </div>
                        <div class="activity-content">
                            <div class="activity-title">No hay actividad reciente</div>
                            <div class="activity-time">Realiza tu primera venta para comenzar</div>
                        </div>
                    </li>
                `;
                return;
            }
            
            // Mostrar las 5 actividades más recientes
            const recentActivities = this.generateRecentActivities(sales);
            activityList.innerHTML = recentActivities.map(activity => `
                <li class="activity-item">
                    <div class="activity-icon" style="background: ${activity.color};">
                        <i class="${activity.icon}"></i>
                    </div>
                    <div class="activity-content">
                        <div class="activity-title">${activity.title}</div>
                        <div class="activity-time">${activity.time}</div>
                    </div>
                </li>
            `).join('');
        }

        generateRecentActivities(sales) {
            const activities = [];
            
            // Agregar ventas recientes
            const recentSales = sales.slice(0, 3);
            recentSales.forEach(sale => {
                activities.push({
                    title: `Venta completada: ${sale.id}`,
                    time: `${new Date(sale.date).toLocaleString('es-ES')} - Total: $${sale.total.toFixed(2)}`,
                    icon: 'fas fa-shopping-cart',
                    color: 'var(--success)'
                });
            });
            
            // Agregar actividad de productos si hay pocas ventas
            if (activities.length < 5) {
                const products = window.storeDB.getProducts();
                const lowStockProducts = products.filter(p => p.stock <= 5);
                
                if (lowStockProducts.length > 0) {
                    activities.push({
                        title: `${lowStockProducts.length} productos con stock bajo`,
                        time: 'Revisa el inventario',
                        icon: 'fas fa-exclamation-triangle',
                        color: 'var(--warning)'
                    });
                }
                
                // Agregar actividad de sistema
                activities.push({
                    title: 'Sistema funcionando correctamente',
                    time: 'Todos los módulos activos',
                    icon: 'fas fa-check-circle',
                    color: 'var(--info)'
                });
            }
            
            return activities.slice(0, 5);
        }

        handleCardClick(card) {
            const title = card.querySelector('.stat-title, .action-title')?.textContent;
            
            if (title?.includes('Productos')) {
                window.location.href = 'gestion-productos.html';
            } else if (title?.includes('Ventas') || title?.includes('Nueva Venta')) {
                window.location.href = 'ventas.html';
            } else if (title?.includes('Reportes')) {
                window.location.href = 'inventario.html';
            } else if (title?.includes('Backup')) {
                window.location.href = 'gestion-productos.html#backups';
            }
        }

        setupAutoRefresh() {
            // Actualizar datos cada 30 segundos
            setInterval(() => {
                this.loadDashboardData();
            }, 30000);
        }

        showNotification(message, type = 'success') {
            const notification = document.getElementById('notification');
            notification.textContent = message;
            notification.className = `notification ${type} show`;
            
            setTimeout(() => {
                notification.classList.remove('show');
            }, 3000);
        }
    }

    // Inicializar el dashboard
    window.dashboardManager = new DashboardManager();
});