public class shipmentHelperforeShip {

    public static void checkShipment( Map<Id, Shipment__c> newMap, Map<Id, Shipment__c> oldMap,
        String insertOrUpdate, String beforeOrAfter, List<Shipment__c> shipListNew ) 
    {
        try {

            if (insertOrUpdate == 'insert' && beforeOrAfter == 'after' && shipListNew != null) {

                Set<String> originAddressSet = new Set<String>();

                // FIX: Use List instead of single Shipment
                Map<String, List<Shipment__c>> originToShipments = new Map<String, List<Shipment__c>>();

                // Step 1: Collect Shipments
                for (Shipment__c ship : shipListNew) {
                    if (ship.Customer_Product_Category__c == 'eSHIP' &&
                        ship.Origin_Address_Name__c != null) {

                        originAddressSet.add(ship.Origin_Address_Name__c);

                        if (!originToShipments.containsKey(ship.Origin_Address_Name__c)) {
                            originToShipments.put(ship.Origin_Address_Name__c, new List<Shipment__c>());
                        }
                        originToShipments.get(ship.Origin_Address_Name__c).add(ship);
                    }
                }

                if (originAddressSet.isEmpty()) return;
                Map<String, Contact> addressBookMap = new Map<String, Contact>();                
                for (Contact con : [ SELECT Id, AddressBook__c, Email, MobilePhone 
                                    FROM Contact WHERE AddressBook__c IN :originAddressSet ]) {
                    addressBookMap.put(con.AddressBook__c, con);
                }
                System.debug('58 addressBookMap :'+addressBookMap);
                // Step 2: RecordType
                RecordType rt = [ SELECT Id FROM RecordType WHERE Name = 'B2C / eShip' LIMIT 1 ];

                // Step 3: Existing Pickups
                Map<String, Pickup__c> pickupMap = new Map<String, Pickup__c>();

                for (Pickup__c p : [ SELECT Id, Shipper_Address__c FROM Pickup__c WHERE Shipper_Address__c IN :originAddressSet
                    AND CreatedDate = TODAY AND RecordTypeId = :rt.Id AND Pickup_Status__c = 'Created' ]) {
                    pickupMap.put(p.Shipper_Address__c, p);
                }

                // Step 4: Create Missing Pickups
                List<Pickup__c> pickupListToInsert = new List<Pickup__c>();

                for (String address : originAddressSet) {
                    if (!pickupMap.containsKey(address)) {

                        Shipment__c sampleShip = originToShipments.get(address)[0];

                        Pickup__c newPickup = new Pickup__c();
                        newPickup.Customer__c = sampleShip.Customer__c;
                        newPickup.Shipper_Name__c = sampleShip.Shipper_Name_TMS__c;
                        newPickup.Shipper_Address__c = address;
                        newPickup.RecordTypeId = rt.Id;
                        newPickup.Pickup_Date__c = Date.today();
                        newPickup.Pickup_Status__c = 'Created';
						// newly added fields
						Contact con = addressBookMap.get(address);
                        if(con!=null)
                        {
                            System.debug('58 con.Email :'+con.Email);
                            System.debug('58 con.MobilePhone :'+con.MobilePhone);
                            newPickup.Shipper_Mobile__c = con.MobilePhone; 
                            newPickup.Shipper_Email__c  = con.Email;                            
                        }

                        pickupListToInsert.add(newPickup);
                    }
                }

                //  Insert ONCE
                if (!pickupListToInsert.isEmpty()) {
                    
                    insert pickupListToInsert;
					/*
                    for (Pickup__c p : pickupListToInsert) {
                        pickupMap.put(p.Shipper_Address__c, p);
                    } */
                }
				/*
                // Step 5: Update Shipments
                List<Shipment__c> shipListToUpdate = new List<Shipment__c>();

                for (String address : originToShipments.keySet()) {

                    Pickup__c p = pickupMap.get(address);

                    if (p == null) continue;

                    for (Shipment__c ship : originToShipments.get(address)) {

                        if (ship.Pickup__c == null) {
                            shipListToUpdate.add(new Shipment__c(
                                Id = ship.Id,
                                Pickup__c = p.Id
                            ));
                        }
                    }
                }

                // Update ONCE
                if (!shipListToUpdate.isEmpty()) {
                    update shipListToUpdate;
                } */
            }

        } catch (Exception e) {
            System.debug('Error: ' + e.getMessage());
        }
    }
}