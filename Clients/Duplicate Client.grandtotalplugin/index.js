// Duplicate Client: copies each selected client and opens the last copy.
//
// Copied: the client's own data - address, contact details, payment terms,
// currency, language, layouts, client group (and with it the tax rules),
// VAT and tax numbers, bank account, rate, discount, notes, custom fields and
// the values e-invoice plugins keep on the client.
// Not copied: contact persons, labels, documents, projects, payments and time entries,
// and everything that identifies a client - it gets its own client number,
// creation date and identifiers. A SEPA mandate belongs to one client only,
// so mandate ID and date stay empty.

var ATTRIBUTES = [
	"organization", "title", "salutation", "firstName", "middleName", "lastName", "department",
	"address", "zip", "city", "state", "countryCode",
	"email", "phoneNumber",
	"taxID", "taxNumber", "legalRegistrationID",
	"iban", "bic", "sepaCreditorID",
	"payInterval", "rate", "discount", "useGrossPrices",
	"preferredSendType", "sendPluginIdentifier",
	"subject", "internalReference", "color", "notes",
	"customValuesJSON"
];

// shared records: the copy refers to the same currency, layout, group ...
var SHARED = [
	"currency", "language", "paymentType", "clientGroup", "teamMember",
	"layout", "estimateLayout", "statementLayout"
];

var META_ATTRIBUTES = ["name", "type", "category", "string", "number", "date", "data"];

function run() {
	var copies = [];
	var originals = [];
	for (var record of query().records()) {
		// a contact person stands for its client
		var client = record.parent ? record.parent : record;
		if (!originals.some(function (done) { return equalRecords(done, client); })) {
			originals.push(client);
			copies.push(duplicate(client));
		}
	}
	return copies;
}

function duplicate(client) {
	// insertRecord sets up a new client: own uid, creation date and client number
	var copy = insertRecord("Client");

	for (var key of ATTRIBUTES.concat(SHARED)) {
		copy.setValueForKey(client.valueForKey(key), key);
	}

	if (client.organization) {
		copy.organization = client.organization + " (" + localize("Copy") + ")";
	} else if (client.lastName) {
		copy.lastName = client.lastName + " (" + localize("Copy") + ")";
	}

	// custom fields of documents that still keep them as records
	for (var value of client.customValues.records()) {
		var newValue = insertRecord("CustomValue");
		newValue.name = value.name;
		newValue.field = value.field;
		newValue.document = copy;
	}

	// values plugins keep on the client (e.g. the e-invoice routing ID)
	for (var meta of client.metaValues.records()) {
		var newMeta = insertRecord("MetaValue");
		for (var key of META_ATTRIBUTES) {
			newMeta.setValueForKey(meta.valueForKey(key), key);
		}
		newMeta.document = copy;
	}

	return copy;
}

// the returned copies: GrandTotal opens the last one
run();
