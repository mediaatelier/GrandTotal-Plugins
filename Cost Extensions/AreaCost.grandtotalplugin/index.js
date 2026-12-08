// CostExtension plugin: Area.
// Receives a row { values: {<customValuesJSON>}, quantity, unit, unitPrice, notes }
// and returns { amount, billedQuantity, unitCode, values: {...}, warnings: {...} }.
// A position billed per area such as "3 plans of 0.84 x 1.189 m,
// 3.00 m² x 12.00 = 36.00": quantity is the number of pieces, unitPrice the
// price per square unit, values.width and values.length the size of one piece
// in the item's unit. No conversion: m gives m², cm cm², mm mm² (the unit may
// also be written as area: m2, m², qm, cm², mm² ...). Any other unit text
// gives a plain number without an area unit.
// totalArea = quantity x width x length, rounded to 2 decimals; amount =
// totalArea x unitPrice, rounded to cents, so the printed area x price is the
// amount. For m, cm and mm billedQuantity = totalArea with unitCode MTK, CMK
// or MMK: the e-invoice line is total area x price per square unit.
// With a billed quantity the derived value billedUnit is the area unit (m²,
// cm², mm²): GrandTotal prints it with the billed quantity in the layout's
// quantity and unit placeholders, so quantity x price there is the amount.
// GrandTotal stores amount, billedQuantity, unitCode and the derived values
// (pieceArea, totalArea, areaUnit, billedUnit, calculation) in the JSON and
// applies the discount. The area per piece is pieceArea, not area: the
// placeholder keys share one label table with the prefix "area", so a key
// "area" would rename the placeholder submenu.
// calculation reads "3 × 0,60 × 1,00 m = 1,80 m²" in the document's number
// format: for m width and length with at least 2 decimals, more when the
// value has more ("0,594 × 0,841 m"); for cm, mm and any other unit in the
// natural format ("594 × 841 mm", "0,6 × 1"); the quantity as entered, the
// total area always with 2 decimals.

var MESSAGES = {
	de: { width: "Breite fehlt", length: "Länge fehlt" },
	en: { width: "Width missing", length: "Length missing" },
	es: { width: "Falta el ancho", length: "Falta el largo" },
	fr: { width: "Largeur manquante", length: "Longueur manquante" },
	it: { width: "Larghezza mancante", length: "Lunghezza mancante" },
	nl: { width: "Breedte ontbreekt", length: "Lengte ontbreekt" }
};

function messages()
{
	var language = "en";
	try { language = new Intl.NumberFormat().resolvedOptions().locale.substring(0, 2); } catch (e) {}
	return MESSAGES[language] || MESSAGES.en;
}

function parseNumber(value)
{
	var s = String(value == null ? "" : value).split(" ").join("").split("'").join("");
	var lastComma = s.lastIndexOf(",");
	var lastDot = s.lastIndexOf(".");
	if (lastComma > lastDot) { s = s.split(".").join("").replace(",", "."); }
	else if (lastComma >= 0) { s = s.split(",").join(""); }
	var n = parseFloat(s);
	return isNaN(n) ? NaN : n;
}

// trim the float noise first (4.67 x 2.5 is 1167.4999.. cents, not 1167.5),
// then round half up to 2 decimals
function round2(n)
{
	return Math.round(Number((n * 100).toFixed(6))) / 100;
}

var CODES = { "m": "MTK", "cm": "CMK", "mm": "MMK" };

// fraction digits of a width or length in the calculation: for m at least 2,
// more when the value has more (0.6 -> 2, 0.594 -> 3, 1.1892 -> 4), counted
// on 6 decimals so float noise does not count; for cm, mm and any other unit
// undefined, so formattedNumber() keeps the natural format ("594 × 841 mm")
function sizeDecimals(unit, n)
{
	if (unit !== "m") { return undefined; }
	var s = n.toFixed(6);
	var end = s.length;
	while (s.charAt(end - 1) === "0") { end--; }
	var digits = end - s.indexOf(".") - 1;
	return digits > 2 ? digits : 2;
}

// the length unit of the item's unit text: "cm²", "CM2", "qm." -> cm, cm, m;
// "" for any other text
var UNITS = {
	"m": "m", "m2": "m", "m²": "m", "qm": "m", "sqm": "m",
	"cm": "cm", "cm2": "cm", "cm²": "cm",
	"mm": "mm", "mm2": "mm", "mm²": "mm"
};

function lengthUnit(text)
{
	var unit = String(text || "").trim().toLowerCase();
	if (unit.charAt(unit.length - 1) === ".") { unit = unit.substring(0, unit.length - 1).trim(); }
	return UNITS[unit] || "";
}

function evaluate(row)
{
	var values = (row && row.values) || {};
	var unit = lengthUnit(row && row.unit);
	var width = parseNumber(values.width);
	var length = parseNumber(values.length);
	var quantity = parseNumber(row && row.quantity);
	if (isNaN(quantity)) { quantity = 0; }
	var unitPrice = parseNumber(row && row.unitPrice);
	if (isNaN(unitPrice)) { unitPrice = 0; }

	var warnings = {};
	if (!(width > 0)) { warnings.width = messages().width; width = 0; }
	if (!(length > 0)) { warnings.length = messages().length; length = 0; }

	var area = width * length;
	var areaUnit = unit ? unit + "²" : "";
	var totalArea = round2(quantity * area);
	var amount = round2(totalArea * unitPrice);
	var derived = { pieceArea: round2(area).toFixed(2), totalArea: totalArea.toFixed(2), areaUnit: areaUnit };
	if (width > 0 && length > 0)
	{
		derived.calculation = formattedNumber(quantity) + " × " + formattedNumber(width, sizeDecimals(unit, width)) + " × " + formattedNumber(length, sizeDecimals(unit, length)) + (unit ? " " + unit : "") + " = " + formattedNumber(totalArea, 2) + (areaUnit ? " " + areaUnit : "");
	}
	var result = { amount: amount.toFixed(2), values: derived, warnings: warnings };
	if (CODES[unit])
	{
		result.billedQuantity = totalArea.toFixed(2);
		result.unitCode = CODES[unit];
		derived.billedUnit = areaUnit;
	}
	return result;
}
