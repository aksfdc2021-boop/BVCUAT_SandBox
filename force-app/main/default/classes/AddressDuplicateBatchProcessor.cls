public with sharing class AddressDuplicateBatchProcessor
implements Database.Batchable<SObject> {

    private static Decimal THRESHOLD = 0.65;
    Id shippingRT;

    public AddressDuplicateBatchProcessor(){
        shippingRT = Schema.SObjectType.AddressBook__c
            .getRecordTypeInfosByDeveloperName()
            .get('Shipping')
            .getRecordTypeId();
    }

    // =====================================
    // START → CUSTOMER WISE
    // =====================================
    public Database.QueryLocator start(Database.BatchableContext bc){
        return Database.getQueryLocator([
            SELECT Id
            FROM Account
            WHERE Id IN (
                SELECT Customer__c
                FROM AddressBook__c
                WHERE RecordTypeId = :shippingRT
                AND Is_Active__c = true
            )
        ]);
    }

    // =====================================
    // EXECUTE
    // =====================================
    public void execute(Database.BatchableContext bc, List<Account> scope){

        List<AddressBook__c> updates = new List<AddressBook__c>();

        // ✅ Collect Account Ids
        Set<Id> accIds = new Set<Id>();
        for(Account acc : scope){
            accIds.add(acc.Id);
        }

        // ✅ SINGLE QUERY (FIX)
        List<AddressBook__c> allAddresses = [
            SELECT Id, Address1__c, Address2__c,
                   City__c, Pincode__c, AI_short_code__c,
                   Customer__c, Customer__r.AI_Remarks__c
            FROM AddressBook__c
            WHERE Customer__c IN :accIds
            AND RecordTypeId = :shippingRT
            AND Is_Active__c = true
        ];

        // ✅ GROUP BY CUSTOMER
        Map<Id, List<AddressBook__c>> accMap = new Map<Id, List<AddressBook__c>>();

        for(AddressBook__c rec : allAddresses){
            if(!accMap.containsKey(rec.Customer__c)){
                accMap.put(rec.Customer__c, new List<AddressBook__c>());
            }
            accMap.get(rec.Customer__c).add(rec);
        }

        // =====================================
        // ORIGINAL LOGIC
        // =====================================
        for(Account acc : scope){

            List<AddressBook__c> addrList = accMap.get(acc.Id);
            if(addrList == null || addrList.isEmpty()) continue;

            Integer counter = 1;

            List<AddressBook__c> validList = new List<AddressBook__c>();

            // ✅ VALID / INVALID SPLIT
            for(AddressBook__c rec : addrList){

                if(rec.Customer__r.AI_Remarks__c != null &&
                   rec.Customer__r.AI_Remarks__c.startsWith('VALID')){

                    // clear before regrouping
                    rec.AI_short_code__c = null;
                    validList.add(rec);

                } else {

                    // INVALID → clear shortcode
                    rec.AI_short_code__c = null;
                    updates.add(rec);
                }
            }

            if(validList.isEmpty()) continue;

            Boolean[] used = new Boolean[validList.size()];
            for(Integer i=0;i<used.size();i++) used[i] = false;

            for(Integer i=0;i<validList.size();i++){

                if(used[i]) continue;

                List<AddressBook__c> groupList = new List<AddressBook__c>();
                groupList.add(validList[i]);
                used[i] = true;

                String base = normalize(build(validList[i]));

                for(Integer j=i+1;j<validList.size();j++){

                    if(used[j]) continue;

                    String cmp = normalize(build(validList[j]));

                    if(tokenSimilarity(base, cmp) >= THRESHOLD){
                        groupList.add(validList[j]);
                        used[j] = true;
                    }
                }

                // =====================================
                // ASSIGN LOGIC
                // =====================================
                if(groupList.size() > 1){

                    String code = 'AI-' + String.valueOf(counter).leftPad(3,'0');

                    for(AddressBook__c rec : groupList){
                        rec.AI_short_code__c = code;
                        updates.add(rec);
                    }

                    counter++;

                } else {

                    AddressBook__c rec = groupList[0];
                    rec.AI_short_code__c = 'UNIQUE';
                    updates.add(rec);
                }
            }
        }

        if(!updates.isEmpty()){
            Database.update(updates,false);
        }
    }

    public void finish(Database.BatchableContext bc){
        System.debug('Address duplicate processing completed');
    }

    // =====================================
    // BUILD ADDRESS
    // =====================================
    private static String build(AddressBook__c a){
        return (a.Address1__c==null?'':a.Address1__c)+' '+
               (a.Address2__c==null?'':a.Address2__c)+' '+
               (a.City__c==null?'':a.City__c)+' '+
               (a.Pincode__c==null?'':a.Pincode__c);
    }

    // =====================================
    // NORMALIZE
    // =====================================
    private static String normalize(String s){

        if(s == null) return '';

        s = s.toLowerCase();

        s = s.replace('bengaluru','bangalore');
        s = s.replace('bangaluru','bangalore');
        s = s.replace('bombay','mumbai');
        s = s.replace('madras','chennai');
        s = s.replace('calcutta','kolkata');
        s = s.replace('poona','pune');

        s = ' ' + s + ' ';
        s = s.replace(' rd ',' road ');
        s = s.replace(' ln ',' lane ');
        s = s.replace(' ave ',' avenue ');
        s = s.replace(' str ',' street ');
        s = s.trim();

        s = s.replace('&','and');
        s = s.replaceAll('[^a-z0-9 ]',' ');
        s = s.replaceAll('\\s+',' ').trim();

        return s;
    }

    // =====================================
    // SIMILARITY
    // =====================================
    private static Decimal tokenSimilarity(String a,String b){

        Set<String> setA = new Set<String>();
        Set<String> setB = new Set<String>();

        for(String s : a.split(' '))
            if(s!='') setA.add(s);

        for(String s : b.split(' '))
            if(s!='') setB.add(s);

        Set<String> intersection = new Set<String>();
        intersection.addAll(setA);
        intersection.retainAll(setB);

        Integer unionSize =
            setA.size()+setB.size()-intersection.size();

        if(unionSize == 0) return 0;

        return Decimal.valueOf(intersection.size()) /
               Decimal.valueOf(unionSize);
    }
}