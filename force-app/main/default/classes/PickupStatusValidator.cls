/*Class : PickupStatusValidator 
*Author : Sanket.pisal@bvclogistics.com 
*Date : April 2024 
*Updated : March 2025 */
public class PickupStatusValidator {
    public static void validatePickupStatus(List<Pickup__c> pickupsToUpdate, Map<Id, Pickup__c> oldPickupsMap) {
        
        List<Id> pickupIdsWithError = new List<Id>();
        Map<Id, String> pickupIdToErrorMessages = new Map<Id, String>();
        Map<Id, List<String>> pickupIdToIncompleteShipments = new Map<Id, List<String>>();
        Map<Id, List<String>> pickupIdToMissingBagsShipments = new Map<Id, List<String>>();
        Map<Id, String> pickupIdToName = new Map<Id, String>();

        // Initialize maps
        for (Pickup__c pickup : pickupsToUpdate) {
            pickupIdToIncompleteShipments.put(pickup.Id, new List<String>());
            pickupIdToMissingBagsShipments.put(pickup.Id, new List<String>());
            pickupIdToName.put(pickup.Id, pickup.Name);
        }

        // Query shipments (Added RecordType.Name)
        for (Shipment__c shipment : [
            SELECT Id, Name, Pickup__c, Net_Weight__c, Customer_Product_Category__c, 
                   Shipping_Note_Number__c, Shipment_Value__c, Number_of_Secure_Bags__c,
                   RecordType.Name
            FROM Shipment__c 
            WHERE Pickup__c IN :pickupIdToIncompleteShipments.keySet()
        ]) {

            // ❌ Skip invoice validation for eSHIP
            if (shipment.RecordType.Name != 'eSHIP') {
                if (shipment.Net_Weight__c == null || shipment.Shipment_Value__c == null) {
                    pickupIdToIncompleteShipments.get(shipment.Pickup__c)
                        .add(shipment.Shipping_Note_Number__c);
                }
            }

            // ✅ Keep secure bag validation as-is
            if (shipment.Number_of_Secure_Bags__c == 0 && shipment.Customer_Product_Category__c != 'Hyper local') {
                pickupIdToMissingBagsShipments.get(shipment.Pickup__c)
                    .add(shipment.Shipping_Note_Number__c);
            }
        }

        // Build error messages
        for (Id pickupId : pickupIdToName.keySet()) {
            List<String> missingBagShipments = pickupIdToMissingBagsShipments.get(pickupId);
            List<String> incompleteShipments = pickupIdToIncompleteShipments.get(pickupId);
            String pickupName = pickupIdToName.get(pickupId);
            String errorMessage = '';

            if (!missingBagShipments.isEmpty()) {
                String shipments = String.join(missingBagShipments, ', ');
                errorMessage += '🚫 Missing Secure Bags in Shipment(s): ' + shipments;
            }

            if (!incompleteShipments.isEmpty()) {
                String shipments = String.join(incompleteShipments, ', ');
                if (errorMessage != '') errorMessage += '\n\n';
                errorMessage += '📦 Missing Invoice Details in Shipment(s): ' + shipments;
            }

            if (errorMessage != '') {
                errorMessage += '\n\n For⚠️ PICKUP: ' + pickupName;
                pickupIdToErrorMessages.put(pickupId, errorMessage);
                pickupIdsWithError.add(pickupId);
            }
        }

        // Apply validation
        for (Pickup__c pickup : pickupsToUpdate) {
            if (pickup.Pickup_Status__c == 'Completed' && pickupIdsWithError.contains(pickup.Id)) {
                pickup.addError(pickupIdToErrorMessages.get(pickup.Id), false);
            }
        }
    }
}