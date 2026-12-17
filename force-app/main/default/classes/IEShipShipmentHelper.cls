public class IEShipShipmentHelper {

    public static void calculateCharges(List<IEShip_Shipment__c> records){

        List<IEShip_Shipment__c> updates = new List<IEShip_Shipment__c>();

        for(IEShip_Shipment__c rec : records){

            
            if(rec.Through__c == null || rec.Actual_Weight__c == null){
                continue;
            }

            
            if(rec.Through__c == 'FEDEX'){
                continue;
            }

            Decimal freight = 0;
            Decimal weightCharge = 0;

            
            String zone = 'A';

            
            if(rec.Through__c == 'DHL'){
                if(zone == 'A') freight = 4799;
                if(zone == 'B') freight = 5399;
                if(zone == 'C') freight = 6999;
            }
            else if(rec.Through__c == 'UPS'){
                if(zone == 'A') freight = 5999;
                if(zone == 'B') freight = 6599;
                if(zone == 'C') freight = 7599;
            }

           
            Decimal weight = rec.Actual_Weight__c;

            if(weight > 250){

                Decimal excess = weight - 250;
                Decimal slabs = Math.ceil(excess / 500);

                if(rec.Through__c == 'DHL'){
                    weightCharge = slabs * 600;
                }
                else if(rec.Through__c == 'UPS'){
                    weightCharge = slabs * 700;
                }
            }

            
            Decimal total = freight + weightCharge;

            
            Decimal tax = (total * 18) / 100;

            
            tax = tax.setScale(2);

            
            Decimal declaredValue = 10000; 

            if(rec.Through__c == 'DHL' && declaredValue > 15000){
                rec.addError('DHL shipment value cannot exceed $15,000');
            }

            if(rec.Through__c == 'UPS' && declaredValue > 5000){
                rec.addError('UPS shipment value cannot exceed $5,000');
            }

            
            IEShip_Shipment__c upd = new IEShip_Shipment__c(
                Id = rec.Id,
                Freight__c = freight,
                Weight_Charges__c = weightCharge,
                Tot_Chgs__c = total,
                Total_Tax__c = tax
            );

            updates.add(upd);
        }

        if(!updates.isEmpty()){
            update updates;
        }
    }
}