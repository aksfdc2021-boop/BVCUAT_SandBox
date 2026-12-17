public class AddressDuplicateServiceMaha {

    public static void processMaharashtraAddresses() {

        // Fetch all Maharashtra AddressBook shipping records
        List<AddressBook__c> addrList = [
            SELECT Id, ADDRESS1__c, ADDRESS2__c, STATE__c, PINCODE__c, AI_short_code__c
            FROM AddressBook__c
            WHERE STATE__c = 'Maharashtra'
            AND PINCODE__c != null
            AND RecordType.DeveloperName = 'Shipping'
        ];

        System.debug('Total Maharashtra AddressBook Records: ' + addrList.size());

        // Group by pincode
        Map<String, List<AddressBook__c>> pincodeMap = new Map<String, List<AddressBook__c>>();

        for (AddressBook__c rec : addrList) {
            if (!pincodeMap.containsKey(rec.Pincode__c)) {
                pincodeMap.put(rec.Pincode__c, new List<AddressBook__c>());
            }
            pincodeMap.get(rec.Pincode__c).add(rec);
        }

        System.debug('Unique Pincodes: ' + pincodeMap.keySet().size());

        List<AddressBook__c> toUpdate = new List<AddressBook__c>();

        // Loop each pincode
        for (String pin : pincodeMap.keySet()) {

            List<AddressBook__c> groupList = pincodeMap.get(pin);

            System.debug('Processing Pincode ' + pin + ' — Records Found: ' + groupList.size());

            if (groupList.size() > 1) {

                // mark all duplicates
                for (AddressBook__c rec : groupList) {
                    rec.AI_short_code__c = '001';   // 100% match (basic version)
                    toUpdate.add(rec);
                }
            }
        }

        if (!toUpdate.isEmpty()) {
            update toUpdate;
            System.debug('Updated Records: ' + toUpdate.size());
        }
    }
}