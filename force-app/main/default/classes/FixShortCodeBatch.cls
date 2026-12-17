public without sharing class FixShortCodeBatch 
        implements Database.Batchable<SObject>, Database.Stateful {

    Map<Id, String>     customerPrefix   = new Map<Id, String>();
    Map<String, String> comboToCode      = new Map<String, String>();
    Map<Id, Integer>    customerCounter  = new Map<Id, Integer>();
    Set<String>         usedPrefixes     = new Set<String>();
    Set<String>         usedCodes        = new Set<String>();

    // ✅ Valid format: exactly 4 uppercase letters + 4 digits e.g. AQQC0001
    private Boolean isInvalidCode(String code) {
        if (code == null) return true;
        return !Pattern.matches('[A-Z]{4}[0-9]{4}', code);
    }

    public Database.QueryLocator start(Database.BatchableContext bc) {

        // STEP 1: Load all existing VALID codes to continue sequence from
        for (AddressBook__c existing : [
            SELECT Id, AI_short_code__c, Customer__c, PINCODE__c
            FROM AddressBook__c
            WHERE AI_short_code__c != NULL
            AND RecordType.Name = 'Shipping'
            AND PINCODE__c != NULL
            AND Customer__c != NULL
        ]) {
            String code = existing.AI_short_code__c;
            
            // Only load correctly formatted codes
            if (isInvalidCode(code)) continue;

            usedCodes.add(code);

            String prefix = code.substring(0, 4);
            Integer seq   = Integer.valueOf(code.substring(4));

            if (!customerPrefix.containsKey(existing.Customer__c)) {
                customerPrefix.put(existing.Customer__c, prefix);
                usedPrefixes.add(prefix);
            }

            String key = existing.Customer__c + '_' + existing.PINCODE__c;
            if (!comboToCode.containsKey(key)) {
                comboToCode.put(key, code);
            }

            if (!customerCounter.containsKey(existing.Customer__c)) {
                customerCounter.put(existing.Customer__c, seq + 1);
            } else if (seq + 1 > customerCounter.get(existing.Customer__c)) {
                customerCounter.put(existing.Customer__c, seq + 1);
            }
        }

        System.debug('✅ Existing prefixes loaded : ' + usedPrefixes.size());
        System.debug('✅ Existing combos loaded   : ' + comboToCode.size());
        System.debug('✅ Existing codes loaded    : ' + usedCodes.size());

        List<String> sorted = new List<String>(usedPrefixes);
        sorted.sort();
        System.debug('✅ Last prefix found        : ' + sorted[sorted.size() - 1]);

        // STEP 2: Fetch ALL shipping records — filter bad ones in execute()
        return Database.getQueryLocator([
            SELECT Id, Name, PINCODE__c, Customer__c, AI_short_code__c
            FROM AddressBook__c
            WHERE RecordType.Name = 'Shipping'
            AND PINCODE__c != NULL
            AND Customer__c != NULL
            ORDER BY Customer__c, PINCODE__c
        ]);
    }

    public void execute(Database.BatchableContext bc, List<SObject> scope) {
        List<AddressBook__c> updList = new List<AddressBook__c>();

        for (SObject s : scope) {
            AddressBook__c rec = (AddressBook__c) s;

            // ✅ Skip ONLY if already in correct format (4 letters + 4 digits)
            if (!isInvalidCode(rec.AI_short_code__c)) {
                continue;
            }

            System.debug('🔧 Fixing: ' + rec.Id + 
                         ' | Current: ' + rec.AI_short_code__c);

            // Assign new prefix for new customers
            if (!customerPrefix.containsKey(rec.Customer__c)) {
                String newPrefix = generateNextPrefix();
                customerPrefix.put(rec.Customer__c, newPrefix);
                customerCounter.put(rec.Customer__c, 1);
                System.debug('🆕 New Customer: ' + rec.Customer__c + 
                             ' → Prefix: ' + newPrefix);
            }

            // One code per Customer + Pincode
            String key = rec.Customer__c + '_' + rec.PINCODE__c;
            if (!comboToCode.containsKey(key)) {
                String seq     = String.valueOf(
                    customerCounter.get(rec.Customer__c)
                ).leftPad(4, '0');
                String newCode = customerPrefix.get(rec.Customer__c) + seq;

                if (usedCodes.contains(newCode)) {
                    System.debug('⚠️ Clash: ' + newCode + ' | Skipping: ' + rec.Id);
                    continue;
                }

                comboToCode.put(key, newCode);
                usedCodes.add(newCode);
                customerCounter.put(
                    rec.Customer__c,
                    customerCounter.get(rec.Customer__c) + 1
                );
            }

            String oldCode       = rec.AI_short_code__c;
            rec.AI_short_code__c = comboToCode.get(key);

            System.debug('✅ ' + rec.Id +
                         ' | Old: ' + oldCode +
                         ' → New: ' + rec.AI_short_code__c);

            updList.add(rec);
        }

        if (!updList.isEmpty()) {
            Database.SaveResult[] results = Database.update(updList, false);
            Integer success = 0, failed = 0;

            for (Integer i = 0; i < results.size(); i++) {
                if (results[i].isSuccess()) {
                    success++;
                } else {
                    failed++;
                    System.debug('❌ FAILED: ' + updList[i].Id +
                                 ' | ' + results[i].getErrors()[0].getMessage());
                }
            }
            System.debug('Chunk → ✅ ' + success + ' | ❌ ' + failed);
        }
    }

    public void finish(Database.BatchableContext bc) {
        System.debug('=== FixShortCodeBatch Complete ===');
        System.debug('Total combos processed: ' + comboToCode.size());
    }

    private String generateNextPrefix() {
        if (usedPrefixes.isEmpty()) {
            usedPrefixes.add('AAAA');
            return 'AAAA';
        }
        List<String> sorted = new List<String>(usedPrefixes);
        sorted.sort();
        String last = sorted[sorted.size() - 1];
        String next = incrementPrefix(last);
        usedPrefixes.add(next);
        return next;
    }

    private String incrementPrefix(String code) {
        List<String> chars = new List<String>();
        for (Integer i = 0; i < 4; i++) chars.add(code.substring(i, i + 1));
        Integer index = 3;
        while (index >= 0) {
            Integer ascii = chars[index].charAt(0);
            if (ascii < 90) {
                ascii++;
                chars[index] = String.fromCharArray(new List<Integer>{ ascii });
                break;
            } else {
                chars[index] = 'A';
                index--;
            }
        }
        return chars[0] + chars[1] + chars[2] + chars[3];
    }
}