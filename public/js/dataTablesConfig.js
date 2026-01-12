/**
 * ========================================
 * DataTables Configuration
 * Student Attendance System
 * ========================================
 * 
 * This file initializes and configures DataTables
 * with Thai language support and custom styling.
 * 
 * Compatible with jQuery Slim (no animations)
 */

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function () {

    // Check if DataTable library is loaded
    if (typeof $ === 'undefined' || typeof $.fn.DataTable === 'undefined') {
        console.warn('jQuery or DataTables library not loaded');
        return;
    }

    // Thai Language Configuration
    const thaiLanguage = {
        "emptyTable": "ไม่มีข้อมูล",
        "info": "แสดง _START_ ถึง _END_ จาก _TOTAL_ รายการ",
        "infoEmpty": "แสดง 0 ถึง 0 จาก 0 รายการ",
        "infoFiltered": "(กรองจากทั้งหมด _MAX_ รายการ)",
        "infoPostFix": "",
        "thousands": ",",
        "lengthMenu": "แสดง _MENU_ รายการ",
        "loadingRecords": "กำลังโหลด...",
        "processing": "กำลังประมวลผล...",
        "search": "ค้นหา:",
        "zeroRecords": "ไม่พบข้อมูลที่ตรงกัน",
        "paginate": {
            "next": "ถัดไป",
            "previous": "ก่อนหน้า"
        },
        "aria": {
            "sortAscending": ": เรียงจากน้อยไปมาก",
            "sortDescending": ": เรียงจากมากไปน้อย"
        }
    };

    // Default DataTable Configuration
    const defaultConfig = {
        language: thaiLanguage,
        pageLength: 10,
        lengthMenu: [[5, 10, 25, 50, -1], [5, 10, 25, 50, "ทั้งหมด"]],
        responsive: true,
        autoWidth: false,
        ordering: true,
        searching: true,
        paging: true,
        pagingType: "simple_numbers",
        info: true,
        stateSave: true,
        stateDuration: 60 * 60, // State lasts for 1 hour

        // Init complete callback - style elements after init
        initComplete: function (settings, json) {
            const wrapper = $(this).closest('.dataTables_wrapper');

            // Style the search input
            wrapper.find('.dataTables_filter input')
                .addClass('form-control form-control-sm')
                .css({
                    'width': '200px',
                    'display': 'inline-block',
                    'margin-left': '8px'
                })
                .attr('placeholder', 'พิมพ์คำค้นหา...');

            // Style the length select
            wrapper.find('.dataTables_length select')
                .addClass('form-select form-select-sm')
                .css({
                    'width': 'auto',
                    'display': 'inline-block',
                    'margin': '0 8px'
                });

            // Style pagination buttons
            wrapper.find('.dataTables_paginate')
                .addClass('mt-3');

            console.log('DataTable initialized successfully');
        }
    };

    // Initialize #reportingTable (Dashboard main table)
    const reportingTable = document.getElementById('reportingTable');
    if (reportingTable) {
        try {
            // Check if already initialized
            if ($.fn.DataTable.isDataTable('#reportingTable')) {
                console.log('DataTable already initialized: #reportingTable');
                return;
            }

            $('#reportingTable').DataTable({
                ...defaultConfig,
                pageLength: 10,
                order: [], // No default sort - keep server order
                columnDefs: [
                    {
                        orderable: false,
                        targets: -1 // Last column (Actions) - not sortable
                    }
                ]
            });

            console.log('DataTable initialized: #reportingTable');
        } catch (error) {
            console.error('Error initializing reportingTable:', error);
        }
    }

    // Generic initialization for any table with .init-datatable class
    document.querySelectorAll('table.init-datatable').forEach(function (table) {
        if (!$.fn.DataTable.isDataTable(table)) {
            try {
                $(table).DataTable(defaultConfig);
                console.log('DataTable initialized:', table.id || 'unnamed table');
            } catch (error) {
                console.error('Error initializing table:', error);
            }
        }
    });

});

/**
 * Utility Functions
 */

// Refresh DataTable data
function refreshDataTable(selector) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().ajax.reload(null, false);
    }
}

// Search within a DataTable
function searchDataTable(selector, searchTerm) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().search(searchTerm).draw();
    }
}

// Clear all filters
function clearDataTableFilters(selector) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().search('').columns().search('').draw();
    }
}

// Go to specific page
function goToPage(selector, pageNumber) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().page(pageNumber - 1).draw('page');
    }
}

// Get page info
function getPageInfo(selector) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        return table.DataTable().page.info();
    }
    return null;
}

// Destroy and allow reinit
function destroyDataTable(selector) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().destroy();
    }
}
