global class ShippingAddressDedupeBatch
implements Database.Batchable<SObject>, Database.Stateful {

    Integer counter = 0;

    global Database.QueryLocator start(Database.BatchableContext bc) {

        Id shippingRT =
            Schema.SObjectType.AddressBook__c
                .getRecordTypeInfosByDeveloperName()
                .get('Shipping')
                .getRecordTypeId();

        return Database.getQueryLocator([
            SELECT Id, AI_short_code__c
            FROM AddressBook__c
            WHERE RecordTypeId = :shippingRT
            AND City__c != null
            AND Pincode__c != null
            ORDER BY CreatedDate ASC
        ]);
    }

    global void execute(Database.BatchableContext bc, List<AddressBook__c> scope){

        List<AddressBook__c> upd = new List<AddressBook__c>();

        for(AddressBook__c a : scope){

            counter++;

            String code = 'AI-' + String.format('{0,number,000}', new List<Object>{counter});

            if(a.AI_short_code__c != code){
                a.AI_short_code__c = code;
                upd.add(a);
            }
        }

        if(!upd.isEmpty()){

            Database.SaveResult[] sr = Database.update(upd, false);

            for(Integer i=0;i<sr.size();i++){
                if(!sr[i].isSuccess()){
                    for(Database.Error e : sr[i].getErrors()){
                        System.debug('FAILED AddressBook: '+upd[i].Id);
                        System.debug('Reason: '+e.getMessage());
                    }
                }
            }
        }
    }

    global void finish(Database.BatchableContext bc){

        // ===== GLOBAL DUPLICATES =====
        List<AggregateResult> globalAgg = [
            SELECT AI_short_code__c c, COUNT(Id) ct
            FROM AddressBook__c
            WHERE AI_short_code__c != null
            GROUP BY AI_short_code__c
            HAVING COUNT(Id) > 1
        ];

        Integer dupTotal = 0;
        for(AggregateResult a : globalAgg){
            dupTotal += ((Integer)a.get('ct') - 1);
        }

        System.debug('================ GLOBAL SUMMARY ================');
        System.debug('Duplicate Shipping Addresses: '+dupTotal);
        System.debug('================================================');

        // ===== CUSTOMER WISE =====
        List<AggregateResult> custAgg = [
            SELECT Customer__c cust,
                   AI_short_code__c code,
                   COUNT(Id) ct
            FROM AddressBook__c
            WHERE AI_short_code__c != null
            GROUP BY Customer__c, AI_short_code__c
            HAVING COUNT(Id) > 1
        ];

        Map<Id,Integer> custDup = new Map<Id,Integer>();

        for(AggregateResult a : custAgg){
            Id c = (Id)a.get('cust');
            Integer ct = (Integer)a.get('ct') - 1;

            if(!custDup.containsKey(c))
                custDup.put(c,0);

            custDup.put(c, custDup.get(c)+ct);
        }

        System.debug('================ CUSTOMER SUMMARY ================');
        for(Id c : custDup.keySet()){
            System.debug('Customer: '+c+' | Duplicates: '+custDup.get(c));
        }
        System.debug('=================================================');
    }
}