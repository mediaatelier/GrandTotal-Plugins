// Reminder fee: when a follow-up of a configured type is created, the fee is
// recorded as a negative payment on its invoice. That raises the invoice's
// open amount, and with it the amount (and QR code) of the follow-up.

function feeValue(value)
{
	if (value === undefined || value === null || value === "")
	{
		return 0;
	}
	var number = parseFloat(String(value).split(",").join("."));
	if (isNaN(number) || number <= 0)
	{
		return 0;
	}
	return Math.round(number * 100) / 100;
}


function sameName(a, b)
{
	return String(a || "").trim().toLowerCase() == String(b || "").trim().toLowerCase();
}


function feeForType(typeName)
{
	var pairs = [[type1, fee1], [type2, fee2], [type3, fee3]];
	for (var i = 0; i < pairs.length; i++)
	{
		if (String(pairs[i][0] || "").trim().length > 0 && sameName(pairs[i][0], typeName))
		{
			return feeValue(pairs[i][1]);
		}
	}
	return 0;
}


function addReminderFee()
{
	var followUp = query().record();
	if (!followUp || !followUp.followUpType)
	{
		return;
	}
	var typeName = followUp.followUpType.name;
	var fee = feeForType(typeName);
	if (fee == 0)
	{
		return;
	}
	var invoice = followUp.parentDocument;
	if (!invoice || (invoice.entityName != "Invoice" && invoice.entityName != "PartialInvoice"))
	{
		return;
	}
	// GrandTotal attaches payments only to an invoice with an open amount
	if (!(invoice.balance > 0))
	{
		log("Reminder fee: invoice " + invoice.name + " has no open amount, no fee");
		return;
	}
	var payment = insertRecord("Payment");
	payment.amount = -fee;
	payment.dateCreation = followUp.dateCreation;
	payment.notes = localize("Reminder fee") + " " + typeName;
	// Amount before parent: GrandTotal checks it against the open amount. The
	// payment type and currency come from the invoice, as for any payment.
	payment.parentDocument = invoice;
}

addReminderFee();
