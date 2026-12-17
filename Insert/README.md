## GrandTotal Insert Plugins

Called when a record is added.
### Types
- insertInvoice
- insertEstimate
- insertProject
- insertClient
- insertPayment
- insertFollowUp

The type is `insert` followed by the entity name of the new record (see [Entities.md](../Entities.md)), so the list above is not exhaustive: `insertPartialInvoice` and `insertCatalogItem` work the same way, and `insertClient` is also called for a new contact of a client.

Find the API-Documentation at the bottom of the GrandTotal help or by opening this URL in your browser:
grandtotal://openReference

### How it works

The script runs from the top when such a record is created; the new record is available through `query()`. No return value is expected.

See [Plugin-Anatomy.md](../Plugin-Anatomy.md) for the `Info.plist` keys and [JavaScript-API.md](../JavaScript-API.md) for the available functions.

### Sample: Reminder Fee (`InsertFollowUp/ReminderFee`)

Charges a fee when a follow-up (reminder) is created. In the settings, up to three follow-up types are paired with a fee; the name is compared with the follow-up type's name, ignoring case and surrounding spaces. When a follow-up of such a type is created, the plugin records the fee as a negative payment on the invoice. That raises the open amount, so the follow-up's total and its payment QR code include the fee. Follow-ups of other types, and invoices without an open amount, get no fee.

The settings come preconfigured through `default` values in `Globals`: Erinnerung 2.50, 2. Mahnung 5.00, 3. Mahnung 10.00. They apply until the settings are changed, without the settings having been opened. A fee's default is a number (`<real>2.5</real>`), shown in the user's number format. Defaults are not localized, so the type names stay German in every language; change them in the settings to the names of your own follow-up types.

Insert plugins have no menu entry of their own, so the sample also registers the type `pluginsmenu`: GrandTotal lists it in the Plugins menu under its `displayNames.pluginsmenu` title (Plugins › Reminder Fee Settings), with a settings button in the submenu that opens the settings sheet. The script itself is not run from there, so `index.js` needs no branch for it.
