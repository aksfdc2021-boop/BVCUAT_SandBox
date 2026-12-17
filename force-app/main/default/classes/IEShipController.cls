public with sharing class IEShipController {

    // ---------------- USER ACCESS ----------------
    @AuraEnabled(cacheable=true)
    public static Boolean isUserAllowed() {
        
        User u = [SELECT User_Hub__c FROM User WHERE Id = :UserInfo.getUserId()];

        List<Hub__c> hubs = [SELECT Id FROM Hub__c WHERE Name = :u.User_Hub__c AND Hub_Type__c = 'International' LIMIT 1];

        return !hubs.isEmpty();
    }

    // ---------------- SAVE SHIPMENT ----------------
    /*@AuraEnabled
    public static Id createShipment(IEShip_Shipment__c shipmentRec) {

        System.debug('for checking shipmentRec = '+shipmentRec);
        insert shipmentRec;

        return shipmentRec.Id;
    }*/

    @AuraEnabled
    public static Id createShipment(IEShip_Shipment__c shipmentRec) {

        System.debug('for checking shipmentRec = '+shipmentRec);

        // 🔹 1. Get BR Name from lookup
        String branchName = [SELECT Name FROM Hub__c WHERE Id = :shipmentRec.BR__c LIMIT 1].Name;

        // 🔹 2. Branch → Code mapping
        Map<String, String> branchMap = new Map<String, String>{
            'BKC' => 'K',
            'SEEPZ' => 'S'
            
        };

        String branchCode = branchMap.get(branchName);

        if(String.isBlank(branchCode)){
            throw new AuraHandledException('Branch not mapped for HAWB, Select Only BKC and SEEPZ');
        }

        Integer maxRetries = 5;

        for(Integer attempt = 1; attempt <= maxRetries; attempt++) {

            // 🔹 3. Get last HAWB
            List<IEShip_Shipment__c> shipments = [SELECT HAWB_No__c FROM IEShip_Shipment__c WHERE HAWB_No__c LIKE :('IPS/' + branchCode + '%') ORDER BY CreatedDate DESC LIMIT 1];

            Integer nextNumber = 1;

            if(!shipments.isEmpty() && shipments[0].HAWB_No__c != null) {
                String lastHAWB = shipments[0].HAWB_No__c;

                String numberPart = lastHAWB.substring(5); // IPS/K000123
                Integer baseNumber = Integer.valueOf(numberPart);

                nextNumber = baseNumber + attempt; // retry-safe
            }

            String formattedNumber = String.valueOf(nextNumber).leftPad(6, '0');
            shipmentRec.HAWB_No__c = 'IPS/' + branchCode + formattedNumber;

            try {
                insert shipmentRec;
                return shipmentRec.Id; // ✅ success
            } 
            catch (DmlException e) {

                if(e.getMessage().contains('DUPLICATE_VALUE')) {
                    continue; // retry
                }

                throw e;
            }
        }

        throw new AuraHandledException('Unable to generate HAWB');
    }
}