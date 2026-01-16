/**
 * ========================================
 * การตั้งค่า DataTables
 * ระบบเช็คชื่อนักเรียน
 * ========================================
 * 
 * ไฟล์นี้ใช้สำหรับตั้งค่า DataTables
 * ด้วยภาษาไทยและรูปแบบที่กำหนดเอง
 * 
 * รองรับกับ jQuery Slim (ไม่มีแอนิเมชั่น)
 */

// รอ DOM โหลดเสร็จ
document.addEventListener('DOMContentLoaded', function () {

    // ตรวจสอบว่าโหลดไลบรารี DataTable หรือไม่
    if (typeof $ === 'undefined' || typeof $.fn.DataTable === 'undefined') {
        console.warn('jQuery or DataTables library not loaded');
        return;
    }

    // การตั้งค่าภาษาไทย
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

    // การตั้งค่า DataTable เริ่มต้น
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
        stateDuration: 60 * 60, // สถานะจะถูกเก็บไว้ 1 ชั่วโมง

        // Callback เมื่อเริ่มต้นเสร็จ - จัดรูปแบบหลังจากเริ่มต้น
        initComplete: function (settings, json) {
            const wrapper = $(this).closest('.dataTables_wrapper');

            // จัดรูปแบบช่องค้นหา
            wrapper.find('.dataTables_filter input')
                .addClass('form-control form-control-sm')
                .css({
                    'width': '200px',
                    'display': 'inline-block',
                    'margin-left': '8px'
                })
                .attr('placeholder', 'พิมพ์คำค้นหา...');

            // จัดรูปแบบตัวเลือกจำนวนรายการ
            wrapper.find('.dataTables_length select')
                .addClass('form-select form-select-sm')
                .css({
                    'width': 'auto',
                    'display': 'inline-block',
                    'margin': '0 8px'
                });

            // จัดรูปแบบปุ่มเลขหน้า
            wrapper.find('.dataTables_paginate')
                .addClass('mt-3');

            console.log('DataTable initialized successfully');
        }
    };

    // เริ่มต้น #reportingTable (ตารางหลักของ Dashboard)
    const reportingTable = document.getElementById('reportingTable');
    if (reportingTable) {
        try {
            // ตรวจสอบว่าเริ่มต้นแล้วหรือไม่
            if ($.fn.DataTable.isDataTable('#reportingTable')) {
                console.log('DataTable already initialized: #reportingTable');
                return;
            }

            $('#reportingTable').DataTable({
                ...defaultConfig,
                pageLength: 10,
                order: [], // ไม่มีการเรียงลำดับเริ่มต้น - รักษาลำดับจากเซิร์ฟเวอร์
                columnDefs: [
                    {
                        orderable: false,
                        targets: -1 // คอลัมน์สุดท้าย (การดำเนินการ) - ไม่สามารถเรียงลำดับได้
                    }
                ]
            });

            console.log('DataTable initialized: #reportingTable');
        } catch (error) {
            console.error('Error initializing reportingTable:', error);
        }
    }

    // เริ่มต้นแบบทั่วไปสำหรับตารางใดๆ ที่มี class .init-datatable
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
 * ฟังก์ชั่นเสริม
 */

// รีเฟรชข้อมูล DataTable
function refreshDataTable(selector) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().ajax.reload(null, false);
    }
}

// ค้นหาใน DataTable
function searchDataTable(selector, searchTerm) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().search(searchTerm).draw();
    }
}

// ล้างตัวกรองทั้งหมด
function clearDataTableFilters(selector) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().search('').columns().search('').draw();
    }
}

// ไปยังหน้าที่ระบุ
function goToPage(selector, pageNumber) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().page(pageNumber - 1).draw('page');
    }
}

// ดึงข้อมูลหน้า
function getPageInfo(selector) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        return table.DataTable().page.info();
    }
    return null;
}

// ทำลายและอนุญาตให้เริ่มต้นใหม่ได้
function destroyDataTable(selector) {
    var table = $(selector);
    if (table.length && $.fn.DataTable.isDataTable(table)) {
        table.DataTable().destroy();
    }
}
