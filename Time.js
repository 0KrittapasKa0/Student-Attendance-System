const getDateObj = () => new Date();

const getDay = () => {
    return getDateObj().getDate();
}
const getMonth = () => {
    return getDateObj().getMonth() + 1; // เริ่มจาก 0 ดังนั้นต้องบวก 1
}
const getYear = () => {
    return getDateObj().getFullYear();
}
const getFullDate = () => {
    const t = getDateObj();
    return `${t.getDate()}/${t.getMonth() + 1}/${t.getFullYear() + 543}`;
}
const getDBDate = () => {
    const t = getDateObj();
    const y = t.getFullYear() + 543;
    const m = (t.getMonth() + 1).toString().padStart(2, '0');
    const d = t.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
}

module.exports = { getDay, getMonth, getYear, getFullDate, getDBDate }