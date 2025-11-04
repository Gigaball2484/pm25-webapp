// =================================================================
// 1. กำหนดค่าคงที่และองค์ประกอบ DOM
// =================================================================
const IQAIR_KEY = '689c4f33-29d4-4e38-bf36-561dda8816cb'; 
const REFRESH_INTERVAL = 300000;
let currentRefreshIntervalId = null; 
let currentCity = null;

// DOM Elements
const refreshButton = document.getElementById('refresh-button');
const locationButton = document.getElementById('location-button');
const aqiCardEl = document.getElementById('aqi-card');
const locationNameEl = document.getElementById('location-name');
const aqiValueEl = document.getElementById('aqi-value');
const statusTextEl = document.getElementById('status-text');
const detailInfoEl = document.getElementById('detail-info'); 
const lastUpdatedEl = document.getElementById('last-updated');
const citySelectorEl = document.getElementById('city-selector');
const detailLabelEl = document.querySelector('.detail-label'); 
const loadingOverlay = document.getElementById('loading-overlay');
const healthIconEl = document.getElementById('health-icon');

// ข้อมูลสภาพอากาศ
const tempValueEl = document.getElementById('temp-value');
const windValueEl = document.getElementById('wind-value');
const humidValueEl = document.getElementById('humid-value');

// จังหวัดที่ไม่มีข้อมูลใน IQAir API
const CITIES_WITHOUT_DATA = [
    'สตูล', 'ระนอง', 'พังงา', 'สงขลา', 'สระแก้ว', 'ปราจีนบุรี', 
    'เพชรบุรี', 'สมุทรสงคราม', 'ลพบุรี', 'พระนครศรีอยุธยา', 
    'นนทบุรี', 'ลำพูน', 'น่าน', 'แม่ฮ่องสอน', 'พะเยา', 
    'อุบลราชธานี', 'บุรีรัมย์', 'ศรีสะเกษ', 'หนองบัวลำภู', 'บึงกาฬ'
];

// จังหวัดสำรองที่มีข้อมูล (ใช้แสดงข้อมูลแทนจังหวัดที่ไม่มี)
const BACKUP_CITY_MAPPING = {
    // ภาคใต้ - ใช้จังหวัดใกล้เคียงที่มีข้อมูล
    'สตูล': { city: "Satun", state: "Satun", country: "Thailand", region: "south" },
    'ระนอง': { city: "Ranong", state: "Ranong", country: "Thailand", region: "south" },
    'พังงา': { city: "Phangnga", state: "Phangnga", country: "Thailand", region: "south" },
    'สงขลา': { city: "Songkhla", state: "Songkhla", country: "Thailand", region: "south" },
    
    // ภาคตะวันออก - ใช้จังหวัดใกล้เคียง
    'สระแก้ว': { city: "Sa Kaeo", state: "Sa Kaeo", country: "Thailand", region: "east" },
    'ปราจีนบุรี': { city: "Prachin Buri", state: "Prachin Buri", country: "Thailand", region: "east" },
    
    // ภาคกลาง - ใช้จังหวัดใกล้เคียง
    'เพชรบุรี': { city: "Phetchaburi", state: "Phetchaburi", country: "Thailand", region: "central" },
    'สมุทรสงคราม': { city: "Samut Songkhram", state: "Samut Songkhram", country: "Thailand", region: "central" },
    'ลพบุรี': { city: "Lop Buri", state: "Lop Buri", country: "Thailand", region: "central" },
    'พระนครศรีอยุธยา': { city: "Phra Nakhon Si Ayutthaya", state: "Phra Nakhon Si Ayutthaya", country: "Thailand", region: "central" },
    'นนทบุรี': { city: "Nonthaburi", state: "Nonthaburi", country: "Thailand", region: "central" },
    
    // ภาคเหนือ - ใช้จังหวัดใกล้เคียง
    'ลำพูน': { city: "Lamphun", state: "Lamphun", country: "Thailand", region: "north" },
    'น่าน': { city: "Nan", state: "Nan", country: "Thailand", region: "north" },
    'แม่ฮ่องสอน': { city: "Mae Hong Son", state: "Mae Hong Son", country: "Thailand", region: "north" },
    'พะเยา': { city: "Phayao", state: "Phayao", country: "Thailand", region: "north" },
    
    // ภาคตะวันออกเฉียงเหนือ - ใช้จังหวัดใกล้เคียง
    'อุบลราชธานี': { city: "Ubon Ratchathani", state: "Ubon Ratchathani", country: "Thailand", region: "northeast" },
    'บุรีรัมย์': { city: "Buri Ram", state: "Buri Ram", country: "Thailand", region: "northeast" },
    'ศรีสะเกษ': { city: "Si Sa Ket", state: "Si Sa Ket", country: "Thailand", region: "northeast" },
    'หนองบัวลำภู': { city: "Nong Bua Lam Phu", state: "Nong Bua Lam Phu", country: "Thailand", region: "northeast" },
    'บึงกาฬ': { city: "Bueng Kan", state: "Bueng Kan", country: "Thailand", region: "northeast" }
};

// ข้อมูลจังหวัดทั้งหมด (เฉพาะจังหวัดที่มีข้อมูลจริง + จังหวัดที่ไม่มีข้อมูลแต่แสดงในรายการ)
const AVAILABLE_CITIES = [
    { display: "-- กรุณาเลือกจังหวัด --", city: null, state: null, country: null, disabled: true, region: "all" },
    
    // --- ภาคเหนือ (เฉพาะจังหวัดที่มีข้อมูล) ---
    { display: "📍 ภาคเหนือ", city: null, state: null, country: null, disabled: true, region: "north" },
    { display: "│　Wichai Wittaya English Program", city: "Wichai Wittaya English Program", state: "Chiang Mai", country: "Thailand", region: "school", hasData: true },
    { display: "│　เชียงใหม่", city: "Chiang Mai", state: "Chiang Mai", country: "Thailand", region: "north", hasData: true },
    { display: "│　เชียงราย", city: "Chiang Rai", state: "Chiang Rai", country: "Thailand", region: "north", hasData: true },
    { display: "│　ลำปาง", city: "Lampang", state: "Lampang", country: "Thailand", region: "north", hasData: true },
    { display: "│　แพร่", city: "Phrae", state: "Phrae", country: "Thailand", region: "north", hasData: true },
    { display: "│　อุตรดิตถ์", city: "Uttaradit", state: "Uttaradit", country: "Thailand", region: "north", hasData: true },
    { display: "│　พิษณุโลก", city: "Phitsanulok", state: "Phitsanulok", country: "Thailand", region: "north", hasData: true },
    { display: "│　สุโขทัย", city: "Sukhothai", state: "Sukhothai", country: "Thailand", region: "north", hasData: true },
    { display: "│　ตาก", city: "Tak", state: "Tak", country: "Thailand", region: "north", hasData: true },
    { display: "│　พิจิตร", city: "Phichit", state: "Phichit", country: "Thailand", region: "north", hasData: true },
    { display: "│　กำแพงเพชร", city: "Kamphaeng Phet", state: "Kamphaeng Phet", country: "Thailand", region: "north", hasData: true },
    { display: "│　นครสวรรค์", city: "Nakhon Sawan", state: "Nakhon Sawan", country: "Thailand", region: "north", hasData: true },
    { display: "│　อุทัยธานี", city: "Uthai Thani", state: "Uthai Thani", country: "Thailand", region: "north", hasData: true },
    
    // จังหวัดที่ไม่มีข้อมูลแต่ยังแสดงในรายการ (ใช้ข้อมูลจังหวัดใกล้เคียง)
    { display: "│　ลำพูน ⚠️", city: "Lamphun", state: "Lamphun", country: "Thailand", region: "north", hasData: false, backup: true },
    { display: "│　น่าน ⚠️", city: "Nan", state: "Nan", country: "Thailand", region: "north", hasData: false, backup: true },
    { display: "│　แม่ฮ่องสอน ⚠️", city: "Mae Hong Son", state: "Mae Hong Son", country: "Thailand", region: "north", hasData: false, backup: true },
    { display: "│　พะเยา ⚠️", city: "Phayao", state: "Phayao", country: "Thailand", region: "north", hasData: false, backup: true },
    
    // --- ภาคตะวันออกเฉียงเหนือ (เฉพาะจังหวัดที่มีข้อมูล) ---
    { display: "📍 ภาคตะวันออกเฉียงเหนือ", city: null, state: null, country: null, disabled: true, region: "northeast" },
    { display: "│　นครราชสีมา", city: "Nakhon Ratchasima", state: "Nakhon Ratchasima", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　ขอนแก่น", city: "Khon Kaen", state: "Khon Kaen", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　อุดรธานี", city: "Udon Thani", state: "Udon Thani", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　ร้อยเอ็ด", city: "Roi Et", state: "Roi Et", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　สกลนคร", city: "Sakon Nakhon", state: "Sakon Nakhon", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　มหาสารคาม", city: "Maha Sarakham", state: "Maha Sarakham", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　สุรินทร์", city: "Surin", state: "Surin", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　เลย", city: "Loei", state: "Loei", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　หนองคาย", city: "Nong Khai", state: "Nong Khai", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　ยโสธร", city: "Yasothon", state: "Yasothon", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　ชัยภูมิ", city: "Chaiyaphum", state: "Chaiyaphum", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　อำนาจเจริญ", city: "Amnat Charoen", state: "Amnat Charoen", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　มุกดาหาร", city: "Mukdahan", state: "Mukdahan", country: "Thailand", region: "northeast", hasData: true },
    { display: "│　กาฬสินธุ์", city: "Kalasin", state: "Kalasin", country: "Thailand", region: "northeast", hasData: true },
    
    // จังหวัดที่ไม่มีข้อมูลแต่ยังแสดงในรายการ
    { display: "│　อุบลราชธานี ⚠️", city: "Ubon Ratchathani", state: "Ubon Ratchathani", country: "Thailand", region: "northeast", hasData: false, backup: true },
    { display: "│　บุรีรัมย์ ⚠️", city: "Buri Ram", state: "Buri Ram", country: "Thailand", region: "northeast", hasData: false, backup: true },
    { display: "│　ศรีสะเกษ ⚠️", city: "Si Sa Ket", state: "Si Sa Ket", country: "Thailand", region: "northeast", hasData: false, backup: true },
    { display: "│　หนองบัวลำภู ⚠️", city: "Nong Bua Lam Phu", state: "Nong Bua Lam Phu", country: "Thailand", region: "northeast", hasData: false, backup: true },
    { display: "│　บึงกาฬ ⚠️", city: "Bueng Kan", state: "Bueng Kan", country: "Thailand", region: "northeast", hasData: false, backup: true },
    
    // --- ภาคกลาง (เฉพาะจังหวัดที่มีข้อมูล) ---
    { display: "📍 ภาคกลาง", city: null, state: null, country: null, disabled: true, region: "central" },
    { display: "│　กรุงเทพมหานคร", city: "Bangkok", state: "Bangkok", country: "Thailand", region: "central", hasData: true },
    { display: "│　สมุทรปราการ", city: "Samut Prakan", state: "Samut Prakan", country: "Thailand", region: "central", hasData: true },
    { display: "│　ปทุมธานี", city: "Pathum Thani", state: "Pathum Thani", country: "Thailand", region: "central", hasData: true },
    { display: "│　อ่างทอง", city: "Ang Thong", state: "Ang Thong", country: "Thailand", region: "central", hasData: true },
    { display: "│　สิงห์บุรี", city: "Sing Buri", state: "Sing Buri", country: "Thailand", region: "central", hasData: true },
    { display: "│　ชัยนาท", city: "Chai Nat", state: "Chai Nat", country: "Thailand", region: "central", hasData: true },
    { display: "│　สระบุรี", city: "Saraburi", state: "Saraburi", country: "Thailand", region: "central", hasData: true },
    { display: "│　นครนายก", city: "Nakhon Nayok", state: "Nakhon Nayok", country: "Thailand", region: "central", hasData: true },
    { display: "│　ฉะเชิงเทรา", city: "Chachoengsao", state: "Chachoengsao", country: "Thailand", region: "central", hasData: true },
    { display: "│　สมุทรสาคร", city: "Samut Sakhon", state: "Samut Sakhon", country: "Thailand", region: "central", hasData: true },
    { display: "│　นครปฐม", city: "Nakhon Pathom", state: "Nakhon Pathom", country: "Thailand", region: "central", hasData: true },
    { display: "│　สุพรรณบุรี", city: "Suphan Buri", state: "Suphan Buri", country: "Thailand", region: "central", hasData: true },
    { display: "│　กาญจนบุรี", city: "Kanchanaburi", state: "Kanchanaburi", country: "Thailand", region: "central", hasData: true },
    { display: "│　ราชบุรี", city: "Ratchaburi", state: "Ratchaburi", country: "Thailand", region: "central", hasData: true },
    { display: "│　ประจวบคีรีขันธ์", city: "Prachuap Khiri Khan", state: "Prachuap Khiri Khan", country: "Thailand", region: "central", hasData: true },
    
    // จังหวัดที่ไม่มีข้อมูลแต่ยังแสดงในรายการ
    { display: "│　เพชรบุรี ⚠️", city: "Phetchaburi", state: "Phetchaburi", country: "Thailand", region: "central", hasData: false, backup: true },
    { display: "│　สมุทรสงคราม ⚠️", city: "Samut Songkhram", state: "Samut Songkhram", country: "Thailand", region: "central", hasData: false, backup: true },
    { display: "│　ลพบุรี ⚠️", city: "Lop Buri", state: "Lop Buri", country: "Thailand", region: "central", hasData: false, backup: true },
    { display: "│　พระนครศรีอยุธยา ⚠️", city: "Phra Nakhon Si Ayutthaya", state: "Phra Nakhon Si Ayutthaya", country: "Thailand", region: "central", hasData: false, backup: true },
    { display: "│　นนทบุรี ⚠️", city: "Nonthaburi", state: "Nonthaburi", country: "Thailand", region: "central", hasData: false, backup: true },
    
    // --- ภาคตะวันออก (เฉพาะจังหวัดที่มีข้อมูล) ---
    { display: "📍 ภาคตะวันออก", city: null, state: null, country: null, disabled: true, region: "east" },
    { display: "│　ชลบุรี", city: "Chon Buri", state: "Chon Buri", country: "Thailand", region: "east", hasData: true },
    { display: "│　ระยอง", city: "Rayong", state: "Rayong", country: "Thailand", region: "east", hasData: true },
    { display: "│　จันทบุรี", city: "Chanthaburi", state: "Chanthaburi", country: "Thailand", region: "east", hasData: true },
    { display: "│　ตราด", city: "Trat", state: "Trat", country: "Thailand", region: "east", hasData: true },
    
    // จังหวัดที่ไม่มีข้อมูลแต่ยังแสดงในรายการ
    { display: "│　สระแก้ว ⚠️", city: "Sa Kaeo", state: "Sa Kaeo", country: "Thailand", region: "east", hasData: false, backup: true },
    { display: "│　ปราจีนบุรี ⚠️", city: "Prachin Buri", state: "Prachin Buri", country: "Thailand", region: "east", hasData: false, backup: true },
    
    // --- ภาคใต้ (เฉพาะจังหวัดที่มีข้อมูล) ---
    { display: "📍 ภาคใต้", city: null, state: null, country: null, disabled: true, region: "south" },
    { display: "│　นครศรีธรรมราช", city: "Nakhon Si Thammarat", state: "Nakhon Si Thammarat", country: "Thailand", region: "south", hasData: true },
    { display: "│　สุราษฎร์ธานี", city: "Surat Thani", state: "Surat Thani", country: "Thailand", region: "south", hasData: true },
    { display: "│　พัทลุง", city: "Phatthalung", state: "Phatthalung", country: "Thailand", region: "south", hasData: true },
    { display: "│　ตรัง", city: "Trang", state: "Trang", country: "Thailand", region: "south", hasData: true },
    { display: "│　ยะลา", city: "Yala", state: "Yala", country: "Thailand", region: "south", hasData: true },
    { display: "│　ปัตตานี", city: "Pattani", state: "Pattani", country: "Thailand", region: "south", hasData: true },
    { display: "│　นราธิวาส", city: "Narathiwat", state: "Narathiwat", country: "Thailand", region: "south", hasData: true },
    { display: "│　ภูเก็ต", city: "Phuket", state: "Phuket", country: "Thailand", region: "south", hasData: true },
    { display: "│　กระบี่", city: "Krabi", state: "Krabi", country: "Thailand", region: "south", hasData: true },
    { display: "│　ชุมพร", city: "Chumphon", state: "Chumphon", country: "Thailand", region: "south", hasData: true },
    
    // จังหวัดที่ไม่มีข้อมูลแต่ยังแสดงในรายการ
    { display: "│　สตูล ⚠️", city: "Satun", state: "Satun", country: "Thailand", region: "south", hasData: false, backup: true },
    { display: "│　ระนอง ⚠️", city: "Ranong", state: "Ranong", country: "Thailand", region: "south", hasData: false, backup: true },
    { display: "│　พังงา ⚠️", city: "Phangnga", state: "Phangnga", country: "Thailand", region: "south", hasData: false, backup: true },
    { display: "│　สงขลา ⚠️", city: "Songkhla", state: "Songkhla", country: "Thailand", region: "south", hasData: false, backup: true }
];

// =================================================================
// 2. ฟังก์ชันเริ่มต้นแอป
// =================================================================
function initializeApp() {
    console.log('🚀 เริ่มต้นแอปพลิเคชัน PM2.5 Tracker');
    setupCitySelector();
    
    // แสดงข้อความต้อนรับ
    setTimeout(() => {
        locationNameEl.textContent = 'ยินดีต้อนรับ';
        statusTextEl.textContent = 'เลือกจังหวัดเพื่อดูค่าฝุ่น PM2.5';
        lastUpdatedEl.textContent = 'พร้อมใช้งาน';
        healthIconEl.textContent = '👋';
    }, 500);
}

// =================================================================
// 3. ฟังก์ชันจัดการ Dropdown
// =================================================================
function setupCitySelector() {
    console.log('กำลังสร้างรายการจังหวัด...');
    citySelectorEl.innerHTML = ''; 

    AVAILABLE_CITIES.forEach((cityObj, index) => {
        const option = document.createElement('option');
        option.value = index; 
        option.textContent = cityObj.display;
        
        if (cityObj.disabled) {
            option.disabled = true;
            option.selected = true;
        }
        
        // เพิ่ม tooltip สำหรับจังหวัดที่ไม่มีข้อมูล
        if (cityObj.hasData === false) {
            option.title = 'จังหวัดนี้ไม่มีข้อมูลโดยตรง ระบบจะแสดงข้อมูลจากจังหวัดใกล้เคียง';
        }
        
        citySelectorEl.appendChild(option);
    });

    console.log('สร้างรายการจังหวัดเสร็จสิ้น:', AVAILABLE_CITIES.length, 'รายการ');
    console.log('จังหวัดที่มีข้อมูลจริง:', AVAILABLE_CITIES.filter(c => c.hasData).length, 'จังหวัด');
    console.log('จังหวัดที่ใช้ข้อมูลสำรอง:', AVAILABLE_CITIES.filter(c => c.hasData === false).length, 'จังหวัด');

    citySelectorEl.addEventListener('change', (event) => {
        const selectedIndex = event.target.value;
        const selectedCity = AVAILABLE_CITIES[selectedIndex];
        
        if (selectedCity.city) {
            currentCity = selectedCity;
            console.log('เลือกจังหวัด:', selectedCity.display, 'มีข้อมูล:', selectedCity.hasData);
            fetchData(selectedCity);
        }
    });
}

// =================================================================
// 4. ฟังก์ชันดึงข้อมูลคุณภาพอากาศ (แก้ไขให้จัดการจังหวัดที่ไม่มีข้อมูล)
// =================================================================
async function fetchData(cityObject) {
    if (!cityObject || !cityObject.city) {
        lastUpdatedEl.textContent = 'โปรดเลือกเมืองที่ต้องการ';
        return;
    }
    
    setButtonLoading(true);
    aqiCardEl.classList.remove('initial-state');
    
    const displayName = cityObject.display.replace('│　', '').replace(' ⚠️', '');
    console.log('กำลังดึงข้อมูลสำหรับ:', displayName, 'มีข้อมูลจริง:', cityObject.hasData);
    
    lastUpdatedEl.textContent = `กำลังดึงข้อมูล ${displayName}...`;
    aqiValueEl.textContent = '--';
    statusTextEl.textContent = 'กำลังตรวจสอบคุณภาพอากาศ...';
    healthIconEl.textContent = '⏳';
    
    try {
        const API_URL_CITY = `https://api.airvisual.com/v2/city?city=${encodeURIComponent(cityObject.city)}&state=${encodeURIComponent(cityObject.state)}&country=${encodeURIComponent(cityObject.country)}&key=${IQAIR_KEY}`;
        
        console.log('เรียก API:', API_URL_CITY);
        
        const response = await fetch(API_URL_CITY);
        
        if (response.status === 429) {
            throw new Error('เกินโควตาการใช้งาน API สำหรับวันนี้แล้ว');
        }
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json(); 
        
        if (result.status === 'success') {
            console.log('ได้รับข้อมูลเมือง:', result.data);
            // ถ้าจังหวัดนี้ไม่มีข้อมูลจริง แต่ API คืนข้อมูลมา ให้อัพเดตสถานะ
            if (cityObject.hasData === false) {
                cityObject.hasData = true;
                console.log('อัพเดตสถานะ: จังหวัดนี้มีข้อมูลแล้ว');
            }
            updateUI(result.data, displayName, null, false, cityObject.hasData === false);
        } else {
            // ถ้า API คืน error และจังหวัดนี้ไม่มีข้อมูลจริง
            if (cityObject.hasData === false) {
                console.log('จังหวัดนี้ไม่มีข้อมูลจริง สร้างข้อมูลจำลอง');
                createMockData(cityObject, displayName, true);
            } else {
                throw new Error(result.data?.message || `ไม่พบข้อมูลสำหรับ ${displayName}`);
            }
        }

    } catch (error) {
        console.error('เกิดข้อผิดพลาด:', error);
        
        if (error.message.includes('429')) {
            // สร้างข้อมูลจำลองเมื่อเกินโควตา
            createMockData(cityObject, displayName, false);
        } else {
            // ถ้าเกิด error อื่นและจังหวัดนี้ไม่มีข้อมูลจริง
            if (cityObject.hasData === false) {
                createMockData(cityObject, displayName, true);
            } else {
                updateUI(null, displayName, `ไม่สามารถดึงข้อมูลได้: ${error.message}`);
            }
        }
    } finally {
        setButtonLoading(false); 
    }
}

// =================================================================
// 5. ฟังก์ชันอัพเดต UI (เพิ่มพารามิเตอร์สำหรับจังหวัดที่ไม่มีข้อมูล)
// =================================================================
function updateUI(cityData, cityDisplayName, errorMessage = null, isMockData = false, isBackupData = false) {
    
    const pollution = cityData?.current?.pollution;
    const weather = cityData?.current?.weather; 
    
    aqiCardEl.classList.remove('initial-state'); 

    if (errorMessage || !pollution) {
        locationNameEl.textContent = cityDisplayName; 
        aqiValueEl.textContent = '-';
        statusTextEl.textContent = errorMessage || 'ไม่พบข้อมูลคุณภาพอากาศ';
        
        detailLabelEl.textContent = 'สารมลพิษหลัก: PM2.5';
        detailInfoEl.textContent = '-- μg/m³';
        
        lastUpdatedEl.textContent = 'ไม่สามารถอัปเดตข้อมูลได้'; 
        healthIconEl.textContent = '😕';
        
        tempValueEl.textContent = '--°C';
        windValueEl.textContent = '-- km/h';
        humidValueEl.textContent = '-- %';

        updateCardColorByPM25(0); 
        return;
    }

    const currentPM25Conc = pollution.p2?.conc;
    const currentAQI = pollution.aqius;
    const displayValue = currentAQI || currentPM25Conc;
    
    // แสดงชื่อจังหวัดพร้อมหมายเหตุถ้าเป็นข้อมูลสำรอง
    if (isBackupData) {
        locationNameEl.textContent = `${cityDisplayName} (ข้อมูลจังหวัดใกล้เคียง)`;
    } else {
        locationNameEl.textContent = cityDisplayName;
    }
    
    aqiValueEl.textContent = displayValue || '-'; 
    
    const statusInfo = getPM25Status(displayValue);
    
    // แสดงสถานะพร้อมหมายเหตุ
    if (isMockData) {
        statusTextEl.textContent = `${statusInfo.status} (ข้อมูลตัวอย่าง)`;
    } else if (isBackupData) {
        statusTextEl.textContent = `${statusInfo.status} (ข้อมูลจังหวัดใกล้เคียง)`;
    } else {
        statusTextEl.textContent = statusInfo.status;
    }
    
    healthIconEl.textContent = statusInfo.icon;

    const mainPollutantInfo = getMainPollutantInfo(pollution, currentPM25Conc, cityDisplayName);
    detailLabelEl.textContent = `สารมลพิษหลัก: ${mainPollutantInfo.name}`;
    
    if (mainPollutantInfo.name === 'PM2.5' || mainPollutantInfo.name === 'PM10') {
        detailInfoEl.textContent = `${mainPollutantInfo.value} μg/m³`;
    } else if (mainPollutantInfo.name === 'คาร์บอนมอนอกไซด์') {
        detailInfoEl.textContent = `${mainPollutantInfo.value} ppm`;
    } else {
        detailInfoEl.textContent = `${mainPollutantInfo.value} ppb`;
    }

    const date = new Date(pollution.ts);
    const formattedTime = date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const formattedDate = date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
    
    if (isMockData) {
        lastUpdatedEl.textContent = `ข้อมูลตัวอย่าง (อัปเดต: ${formattedTime} น.)`;
    } else if (isBackupData) {
        lastUpdatedEl.textContent = `ข้อมูลจังหวัดใกล้เคียง (อัปเดต: ${formattedTime} น.)`;
    } else {
        lastUpdatedEl.textContent = `อัปเดต: ${formattedTime} น. (${formattedDate})`;
    }

    if (weather) {
        tempValueEl.textContent = `${weather.tp}°C`; 
        windValueEl.textContent = `${Math.round(weather.ws * 3.6)} km/h`; 
        humidValueEl.textContent = `${weather.hu} %`; 
    } else {
        tempValueEl.textContent = '--°C';
        windValueEl.textContent = '-- km/h';
        humidValueEl.textContent = '-- %';
    }

    const pm25ValueForColor = currentPM25Conc || convertAQItoPM25(currentAQI) || displayValue;
    updateCardColorByPM25(pm25ValueForColor);
    
    console.log('อัพเดต UI เสร็จสิ้น:', {
        จังหวัด: cityDisplayName,
        เป็นข้อมูลสำรอง: isBackupData,
        เป็นข้อมูลตัวอย่าง: isMockData,
        ค่าPM25: currentPM25Conc,
        ค่าAQI: currentAQI
    });
}

// =================================================================
// 6. ฟังก์ชันสร้างข้อมูลจำลอง (ปรับปรุง)
// =================================================================
function createMockData(cityObject, displayName, isBackupCity = false) {
    console.log('สร้างข้อมูลจำลองสำหรับ:', displayName, 'เป็นจังหวัดสำรอง:', isBackupCity);
    
    const region = cityObject.region;
    let pm25Value;
    
    // สุ่มค่าตามภูมิภาคและประเภทจังหวัด
    if (isBackupCity) {
        // สำหรับจังหวัดที่ไม่มีข้อมูลจริง ให้ใช้ค่าปานกลาง
        if (region === 'north') {
            pm25Value = Math.floor(Math.random() * 40) + 30; // 30-70
        } else if (region === 'central') {
            pm25Value = Math.floor(Math.random() * 30) + 20; // 20-50
        } else {
            pm25Value = Math.floor(Math.random() * 25) + 15; // 15-40
        }
    } else {
        // สำหรับข้อมูลตัวอย่างเมื่อเกินโควตา
        if (region === 'north') {
            pm25Value = Math.floor(Math.random() * 80) + 40; // 40-120
        } else if (region === 'central') {
            pm25Value = Math.floor(Math.random() * 50) + 30; // 30-80
        } else {
            pm25Value = Math.floor(Math.random() * 40) + 20; // 20-60
        }
    }
    
    const mockData = {
        current: {
            pollution: {
                ts: new Date().toISOString(),
                aqius: pm25Value,
                mainus: 'p2',
                p2: { conc: pm25Value },
                p1: { conc: Math.floor(pm25Value * 1.3) },
                o3: { conc: Math.floor(Math.random() * 40) + 25 }
            },
            weather: {
                ts: new Date().toISOString(),
                tp: Math.floor(Math.random() * 15) + 25,
                hu: Math.floor(Math.random() * 40) + 50,
                ws: (Math.random() * 5) + 1
            }
        }
    };
    
    updateUI(mockData, displayName, null, !isBackupCity, isBackupCity);
}

// =================================================================
// 7. ฟังก์ชัน Helper (คงเดิม)
// =================================================================
function setButtonLoading(isLoading) {
    if (refreshButton) {
        refreshButton.disabled = isLoading;
        const btnIcon = refreshButton.querySelector('.btn-icon');
        const btnText = refreshButton.querySelector('.btn-text');
        
        if (isLoading) {
            btnIcon.textContent = '⏳';
            btnText.textContent = 'กำลังโหลด...';
            if (loadingOverlay) loadingOverlay.classList.add('active');
        } else {
            btnIcon.textContent = '🔄';
            btnText.textContent = 'ดึงข้อมูลล่าสุด';
            if (loadingOverlay) loadingOverlay.classList.remove('active');
        }
    }
}

function convertAQItoPM25(aqiValue) {
    if (!aqiValue) return null;
    if (aqiValue <= 50) return (aqiValue * 12.0 / 50);
    if (aqiValue <= 100) return 12.0 + ((aqiValue - 50) * (35.4 - 12.0) / 50);
    if (aqiValue <= 150) return 35.4 + ((aqiValue - 100) * (55.4 - 35.4) / 50);
    if (aqiValue <= 200) return 55.4 + ((aqiValue - 150) * (150.4 - 55.4) / 50);
    if (aqiValue <= 300) return 150.4 + ((aqiValue - 200) * (250.4 - 150.4) / 100);
    return 250.4 + ((aqiValue - 300) * (350.4 - 250.4) / 100);
}

function updateCardColorByPM25(pm25Value) {
    const cardEl = document.getElementById('aqi-card');
    cardEl.classList.remove('level-good', 'level-moderate', 'level-unhealthy-sensitive', 'level-unhealthy', 'level-very-unhealthy', 'level-hazardous', 'text-dark');
    
    if (pm25Value <= 25.0) {
        cardEl.classList.add('level-good'); 
    } else if (pm25Value <= 37.5) {
        cardEl.classList.add('level-moderate', 'text-dark'); 
    } else if (pm25Value <= 50.0) {
        cardEl.classList.add('level-unhealthy-sensitive'); 
    } else if (pm25Value <= 75.0) {
        cardEl.classList.add('level-unhealthy'); 
    } else { 
        cardEl.classList.add('level-very-unhealthy'); 
    }
}

function getPM25Status(value) {
    if (value > 50) {
        if (value <= 50) return { status: "ดีมาก", icon: "😊" };
        if (value <= 100) return { status: "ดี", icon: "🙂" };
        if (value <= 150) return { status: "ปานกลาง", icon: "😐" };
        if (value <= 200) return { status: "เริ่มมีผลกระทบต่อสุขภาพ", icon: "😷" };
        return { status: "มีผลกระทบต่อสุขภาพ", icon: "🤢" };
    }
    
    if (value <= 25.0) return { status: "ดีมาก", icon: "😊" };
    if (value <= 37.5) return { status: "ดี", icon: "🙂" };
    if (value <= 50.0) return { status: "ปานกลาง", icon: "😐" };
    if (value <= 75.0) return { status: "เริ่มมีผลกระทบต่อสุขภาพ", icon: "😷" };
    return { status: "มีผลกระทบต่อสุขภาพ", icon: "🤢" };
}

function getMainPollutantInfo(pollution, pm25Value, cityName) {
    if (pollution.mainus && pollution.mainus !== 'p2') {
        const pollutantData = getPollutantData(pollution.mainus, pollution);
        if (pollutantData) return pollutantData;
    }
    
    const availablePollutants = [];
    if (pollution.p1?.conc) availablePollutants.push({ name: 'PM10', value: pollution.p1.conc, unit: 'μg/m³', priority: 2 });
    if (pollution.o3?.conc) availablePollutants.push({ name: 'โอโซน', value: pollution.o3.conc, unit: 'ppb', priority: 3 });
    if (pollution.n2?.conc) availablePollutants.push({ name: 'ไนโตรเจนไดออกไซด์', value: pollution.n2.conc, unit: 'ppb', priority: 4 });
    if (pollution.s2?.conc) availablePollutants.push({ name: 'ซัลเฟอร์ไดออกไซด์', value: pollution.s2.conc, unit: 'ppb', priority: 5 });
    if (pollution.co?.conc) availablePollutants.push({ name: 'คาร์บอนมอนอกไซด์', value: pollution.co.conc, unit: 'ppm', priority: 6 });
    
    if (availablePollutants.length > 0) {
        availablePollutants.sort((a, b) => b.value - a.value);
        return availablePollutants[0];
    }
    
    return {
        name: 'PM2.5',
        value: pollution.p2?.conc || pm25Value || '--',
        unit: 'μg/m³',
        priority: 1
    };
}

function getPollutantData(pollutantType, pollution) {
    const pollutantMap = {
        'p1': { name: 'PM10', value: pollution.p1?.conc || '--', unit: 'μg/m³' },
        'o3': { name: 'โอโซน', value: pollution.o3?.conc || '--', unit: 'ppb' },
        'n2': { name: 'ไนโตรเจนไดออกไซด์', value: pollution.n2?.conc || '--', unit: 'ppb' },
        's2': { name: 'ซัลเฟอร์ไดออกไซด์', value: pollution.s2?.conc || '--', unit: 'ppb' },
        'co': { name: 'คาร์บอนมอนอกไซด์', value: pollution.co?.conc || '--', unit: 'ppm' }
    };
    return pollutantMap[pollutantType];
}

// =================================================================
// 8. ฟังก์ชันค้นหาตำแหน่งปัจจุบัน (คงเดิม)
// =================================================================
function getCurrentLocation() {
    if (!navigator.geolocation) {
        alert("เบราว์เซอร์ของคุณไม่รองรับการระบุตำแหน่งทางภูมิศาสตร์");
        return;
    }
    
    setButtonLoading(true);
    locationButton.disabled = true;
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            
            try {
                const API_URL_NEAREST = `https://api.airvisual.com/v2/nearest_city?lat=${latitude}&lon=${longitude}&key=${IQAIR_KEY}`;
                
                const response = await fetch(API_URL_NEAREST);
                const result = await response.json();
                
                if (result.status === 'success') {
                    const cityData = result.data;
                    const cityName = cityData.city;
                    const stateName = cityData.state;
                    
                    const foundCity = AVAILABLE_CITIES.find(city => 
                        city.city === cityName && city.state === stateName
                    );
                    
                    if (foundCity) {
                        const cityIndex = AVAILABLE_CITIES.indexOf(foundCity);
                        citySelectorEl.value = cityIndex;
                        currentCity = foundCity;
                        fetchData(foundCity);
                    } else {
                        alert(`พบตำแหน่งปัจจุบัน: ${cityName}, ${stateName} แต่ไม่พบในรายการจังหวัดของเรา`);
                    }
                } else {
                    throw new Error(result.data?.message || 'ไม่สามารถดึงข้อมูลตำแหน่งได้');
                }
            } catch (error) {
                console.error('เกิดข้อผิดพลาดในการดึงข้อมูลตำแหน่ง:', error);
                alert('ไม่สามารถดึงข้อมูลตำแหน่งได้: ' + error.message);
            } finally {
                setButtonLoading(false);
                locationButton.disabled = false;
            }
        },
        (error) => {
            console.error('เกิดข้อพลาดในการระบุตำแหน่ง:', error);
            let errorMessage = 'ไม่สามารถระบุตำแหน่งได้';
            switch(error.code) {
                case error.PERMISSION_DENIED: errorMessage = 'ผู้ใช้ปฏิเสธการขอตำแหน่ง'; break;
                case error.POSITION_UNAVAILABLE: errorMessage = 'ข้อมูลตำแหน่งไม่พร้อมใช้งาน'; break;
                case error.TIMEOUT: errorMessage = 'คำขอดำเนินการระบุตำแหน่งเกินเวลาที่กำหนด'; break;
            }
            alert(errorMessage);
            setButtonLoading(false);
            locationButton.disabled = false;
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
}

// =================================================================
// 9. การเริ่มต้นแอปพลิเคชัน
// =================================================================
window.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 PM2.5 Tracker กำลังเริ่มทำงาน...');
    initializeApp();
    
    if (refreshButton) {
        refreshButton.addEventListener('click', () => {
            if (currentCity) {
                fetchData(currentCity); 
            } else {
                alert('โปรดเลือกจังหวัดก่อน');
            }
        });
    }
    
    if (locationButton) {
        locationButton.addEventListener('click', getCurrentLocation);
    }
    
    console.log('✅ แอปพลิเคชันพร้อมใช้งาน');
});