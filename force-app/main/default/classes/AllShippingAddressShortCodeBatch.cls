global class AllShippingAddressShortCodeBatch
implements Database.Batchable<SObject> {

    // =========================
    // START
    // =========================
    global Database.QueryLocator start(Database.BatchableContext bc) {

        Id shippingRT =
            Schema.SObjectType.AddressBook__c
                .getRecordTypeInfosByDeveloperName()
                .get('Shipping')
                .getRecordTypeId();

        return Database.getQueryLocator([
            SELECT Id,
                   Customer__c,
                   ADDRESS1__c,
                   ADDRESS2__c,
                   CITY__c,
                   STATE__c,
                   PINCODE__c,
                   AI_short_code__c
            FROM AddressBook__c
            WHERE RecordTypeId = :shippingRT
            AND Customer__c != null
        ]);
    }

    // =========================
    // EXECUTE
    // =========================
    global void execute(Database.BatchableContext bc, List<AddressBook__c> scope){

        List<AddressBook__c> updates = new List<AddressBook__c>();

        // 1️⃣ Collect customers from this chunk
        Set<Id> scopeCustomerIds = new Set<Id>();
        for(AddressBook__c a : scope){
            scopeCustomerIds.add(a.Customer__c);
        }

        // 2️⃣ Find customers having duplicate address combinations
        Set<Id> customersWithDuplicates = new Set<Id>();

        for (AggregateResult ar : [
            SELECT Customer__c cust,
                   ADDRESS1__c,
                   ADDRESS2__c,
                   CITY__c,
                   STATE__c,
                   PINCODE__c,
                   COUNT(Id) cnt
            FROM AddressBook__c
            WHERE Customer__c IN :scopeCustomerIds
            GROUP BY Customer__c,
                     ADDRESS1__c,
                     ADDRESS2__c,
                     CITY__c,
                     STATE__c,
                     PINCODE__c
            HAVING COUNT(Id) > 1
        ]) {
            customersWithDuplicates.add((Id) ar.get('cust'));
        }

        if(customersWithDuplicates.isEmpty()){
            return;
        }

        // 3️⃣ Get max AI code per duplicate customer
        Map<Id, Integer> maxCounter = new Map<Id, Integer>();

        for (AggregateResult ar : [
            SELECT Customer__c cust,
                   MAX(AI_short_code__c) maxCode
            FROM AddressBook__c
            WHERE Customer__c IN :customersWithDuplicates
            AND AI_short_code__c LIKE 'AI-%'
            GROUP BY Customer__c
        ]) {

            String code = (String) ar.get('maxCode');

            if(code != null){
                Integer val = Integer.valueOf(code.replace('AI-', ''));
                maxCounter.put((Id) ar.get('cust'), val);
            }
        }

        // 4️⃣ Assign AI codes ONLY to duplicate customers
        for(AddressBook__c a : scope){

            if(!customersWithDuplicates.contains(a.Customer__c)){
                continue;
            }

            Integer next =
                maxCounter.containsKey(a.Customer__c)
                ? maxCounter.get(a.Customer__c) + 1
                : 1;

            String newCode = 'AI-' + String.valueOf(next).leftPad(3, '0');

            maxCounter.put(a.Customer__c, next);

            if(a.AI_short_code__c != newCode){
                a.AI_short_code__c = newCode;
                updates.add(a);
            }
        }

        if(!updates.isEmpty()){
            Database.update(updates, false);
        }
    }

    // =========================
    // FINISH
    // =========================
    global void finish(Database.BatchableContext bc){
        System.debug('Duplicate-only AI generation completed.');
    }
}