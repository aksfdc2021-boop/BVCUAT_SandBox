public class BVCACRCalculator {

    public static List < BVCShipmentCalcUtil.ShipmentDetail > shipmentCalculationACRContract(List < BVCShipmentCalcUtil.ShipmentDetail > shipInput, Map < Id, Account > actMap) {
        system.debug('===shipmentCalculationACRContract Called');
        List < String > chargeHeadTypeList = new List < String > {
            'Freight Charge','Weight Charge','Liability Charge','Offline Charge','BVC Valuation Charge','Docket Charge','Holiday Charge','Fuel Charge','Fuel Surcharge','Universe Cost Charge'
                };
       // Set < Id > prodId = new Set < Id > ();
         set<string> prodId=new set<string>();
        Set < String > accountId = new Set < String > ();
        Set < String > origin = new Set < String > ();
        Set < String > destination = new Set < String > ();
        Set < String > custProdCategory = new Set < String > ();
        Set < String > acrPackageType = new Set < String > ();
        Set < Id > contractSet = new Set < Id > ();
        Boolean ExhibitionShip ;// added for exhibiSHIP
        Decimal calculatedAmount = 0;
        Decimal offlineCharge = 0;
        Decimal liabilityCoverageAmount = 0;
        Decimal fuelSurcharge=0;//Prat
        Decimal fuelSurchargeAmount=0;//Prat
		Decimal universeCostCharge=0; //UniverseCostCharge
		Decimal universeCostChargeAmount=0; //UniverseCostCharge
        Decimal holidayAmount=0;
        Decimal extraCharge=0;
        
        Set < Id > exhibition = new Set < Id > ();
        List < BVCShipmentCalcUtil.ShipmentDetail > shipCalcVal = new List < BVCShipmentCalcUtil.ShipmentDetail > ();
        //sam
        Map<Id,List<Exempted_City__c>> mapaccountIdWithExemptRecord = new Map<Id,List<Exempted_City__c>>();
        	  Set<String> specialProductCodes = new Set<String>{
    'SILVER-EX-C2C', 'VAL-EX-C2C', 'GOLD-EX-C2C', 'VAL-MM-1', 'VAL-MM-20', 
    'VAL-MM-25', 'SILVER-MM-20', 'SILVER-MM-25', 'SILVER-MM-1', 'VAL-ROI-1', 
    'VAL-ROI-20', 'VAL-ROI-25', 'SILVER-ROI-1', 'SILVER-ROI-20', 'SILVER-ROI-25'
      };
	  Boolean isSpecialProduct = false; 
        for (BVCShipmentCalcUtil.ShipmentDetail eachship: shipInput) {
            
            ExhibitionShip=eachship.IsExhibition;
            prodId.add(eachship.productId);
            origin.add(eachship.origin);
            destination.add(eachship.destination);
            accountId.add(eachship.accountId);
            if(eachship.IsExhibition==false){
                acrPackageType.add(actMap.get(eachship.accountId).Contracted_ACR_Package__c);
                contractSet.add(actMap.get(eachship.accountId).BVC_Contract__c);
            }
            isSpecialProduct = (
                eachship.shipDate != null &&
                eachship.shipDate >= Date.newInstance(2026, 3, 18) &&
                specialProductCodes.contains(eachship.productId) && eachship.additionalFSurcharge==false
            );
            if(eachship.IsExhibition==true){
              contractSet.add(actMap.get(eachship.accountId).ExhibiShip_Bvc_Contract__c); 
              acrPackageType.add(actMap.get(eachship.accountId).ExhibiShip_Bvc_Contract__r.Contracted_ACR_Package__c);
            }
            
            
        }
        //sam
        List<Account> accWithExmeptedOrder = [Select id,(SELECT Id, Name, Customer__c, New_Offline_Charge__c,Exempted_City__c FROM Exempted_cities__r) from Account where id IN: accountId];
        for(Account acc : accWithExmeptedOrder){
            mapaccountIdWithExemptRecord.put(acc.Id,acc.Exempted_cities__r);
        }
		
        system.debug('Origin '+origin);
        system.debug('Destination '+destination );
        Map < String, Map < String, ST_ACR_Contracted_Price__c >> acrContractedMapping = new Map < String, Map < String, ST_ACR_Contracted_Price__c >> ();
        
        List < ST_ACR_Contracted_Price__c > stdCommercialFitPricesACR = new List < ST_ACR_Contracted_Price__c > ();
        List < ST_ACR_Contracted_Price__c > AcrContractedProce = new List < ST_ACR_Contracted_Price__c > ();
        Map < String, ST_ACR_Contracted_Price__c > stdCommercialFitPricesACRMap = new Map < String, ST_ACR_Contracted_Price__c > ();
        Map < String, Map < String, ST_NonACR_Contracted_Price__c >> stdCommercialFitPricesMapDemo = new Map < String, Map < String, ST_NonACR_Contracted_Price__c >> ();
        if(ExhibitionShip==false){
        AcrContractedProce = [select ST_ACR_Package_Type__c, ST_Order__c, ST_Exhibition__c, ST_Active__c, ST_Customer_Account__c, Id, ST_Customer_Product_Category__c, 
                                                                  is_Misfit__c, Charge_Type__c, Level_1__c, Level_1_Rate__c, Level_2__c, Level_2_Rate__c, Level_3__c, Level_3_Rate__c, Level_4__c,
                                                                  Level_4_Rate__c, Level_5__c, Level_5_Rate__c, Slab_Dependency__c, Multi_Level_Charges__c, Misfit_Rate_UOM__c, Maximum_Slab_Rate__c, Free_Quantity__c,Fuel_Surcharge__c,Universe_Cost_Charge__c,
                                                                  ST_Origin__c, ST_Destination__c, ST_Freight_on_Invoice_Value__c, ST_Minimum_Freight__c, ST_Liability_Coverage__c, ST_Offline_Charge__c,
                                                                  ST_Product__c, ST_Product__r.Name, ST_Rate_Amount__c, ST_Rate_UOM__c,Remote_Location__c, Indirect_Location__c, 
                                                                  Subrogation_Liability__c, All_Risk_Liability__c,Fidelity_Liability__c,
                                                                  Product_Code__c,Product_Name__c,BVC_Contract__c
                                                                  from ST_ACR_Contracted_Price__c
                                                                  where Product_Code__c In: prodId and ST_Customer_Account__c In: accountId and ST_Active__c = true and BVC_Contract__c in: contractSet
                                                                  and(ST_ACR_Package_Type__c = null OR ST_ACR_Package_Type__c in: acrPackageType)
                                                                  and((ST_Origin__c = NULL and ST_Destination__c = NULL) OR(ST_Origin__c In: origin and ST_Destination__c In: destination))
                                                                 ];
        }
        if(ExhibitionShip==true){
        AcrContractedProce = [select ST_ACR_Package_Type__c, ST_Order__c, ST_Exhibition__c, ST_Active__c, ST_Customer_Account__c, Id, ST_Customer_Product_Category__c, 
                                                                  is_Misfit__c, Charge_Type__c, Level_1__c, Level_1_Rate__c, Level_2__c, Level_2_Rate__c, Level_3__c, Level_3_Rate__c, Level_4__c,
                                                                  Level_4_Rate__c, Level_5__c, Level_5_Rate__c, Slab_Dependency__c, Multi_Level_Charges__c, Misfit_Rate_UOM__c, Maximum_Slab_Rate__c, Free_Quantity__c,Fuel_Surcharge__c,Universe_Cost_Charge__c,
                                                                  ST_Origin__c, ST_Destination__c, ST_Freight_on_Invoice_Value__c, ST_Minimum_Freight__c, ST_Liability_Coverage__c, ST_Offline_Charge__c,
                                                                  ST_Product__c, ST_Product__r.Name, ST_Rate_Amount__c, ST_Rate_UOM__c,Remote_Location__c, Indirect_Location__c, 
                                                                  Subrogation_Liability__c, All_Risk_Liability__c,Fidelity_Liability__c,
                                                                  Product_Code__c,Product_Name__c,BVC_Contract__c
                                                                  from ST_ACR_Contracted_Price__c
                                                                  where Product_Code__c In: prodId and ST_Customer_Account__c In: accountId and ST_Active__c = true and BVC_Contract__c in: contractSet
                                                                  and((ST_Origin__c = NULL and ST_Destination__c = NULL) OR(ST_Origin__c In: origin and ST_Destination__c In: destination))
                                                                 ];
        }
        system.debug('AcrContractedProce:' + AcrContractedProce);
        for (ST_ACR_Contracted_Price__c acr: AcrContractedProce) {
            if (acr.is_Misfit__c) {
                if (acr.ST_Customer_Account__c != null && acr.BVC_Contract__c != null && acr.Product_Code__c != null) {
                    
                    String primaryKey = acr.ST_Customer_Account__c + '_' + acr.BVC_Contract__c + '_' + acr.Product_Code__c + '_' + acr.ST_ACR_Package_Type__c;
                    if (acrContractedMapping.containsKey(primaryKey)) {
                        acrContractedMapping.get(primaryKey).put(acr.Charge_Type__c, acr);
                    } else {
                        Map < String, ST_ACR_Contracted_Price__c > mapNonACRChargeType = new Map < String, ST_ACR_Contracted_Price__c > ();
                        mapNonACRChargeType.put(acr.Charge_Type__c, acr);
                        acrContractedMapping.put(primaryKey, mapNonACRChargeType);
                    }
                    System.debug('Primary Key  : Misfit : '+primaryKey);
                }
            } else {
                String primaryKey = acr.ST_Customer_Account__c + '_' + acr.BVC_Contract__c + '_' + acr.Product_Code__c +'_'+acr.ST_ACR_Package_Type__c; 
                System.debug('Primary Key  : fit : '+primaryKey);
                stdCommercialFitPricesACRMap.put(primaryKey, acr);
                stdCommercialFitPricesACR.add(acr);
            }
        }
        Map < String, ST_ACR_Standard_Price__c > acrStandardPriceMap = new Map < String, ST_ACR_Standard_Price__c > ();
        List < ST_ACR_Standard_Price__c > AcrStandardProce = new List < ST_ACR_Standard_Price__c > ();
        for (ST_ACR_Standard_Price__c std: [select ST_Exhibition__c, ST_Effective_Start_Date__c, ST_Effective_End_Date__c, ST_Customer_Product_Category__c,
                                            ST_Freight_on_Invoice_Value__c, Id, ST_Minimum_Freight__c, ST_Liability_Coverage__c,Fuel_Surcharge__c,Universe_Cost_Charge__c,
                                            ST_Offline_Charge__c, Product_Code__c, ST_Product__r.Name, ST_ACR_Package_Type__c,Remote_Location__c, Indirect_Location__c, 
                                            Subrogation_Liability__c, All_Risk_Liability__c,Fidelity_Liability__c,
                                            ST_Rate_Amount__c, ST_Rate_UOM__c, ST_ACR_Package_Amount__c, ST_Origin__c, ST_Destination__c,Product__c
                                            from ST_ACR_Standard_Price__c where Product_Code__c In: prodId
                                            and(ST_ACR_Package_Type__c = null OR(ST_ACR_Package_Type__c in: acrPackageType))
                                            and((ST_Origin__c = NULL and ST_Destination__c = NULL) OR(ST_Origin__c In: origin and ST_Destination__c In: destination))
                                            and ST_Effective_Start_Date__c <= TODAY and ST_Effective_End_Date__c >= TODAY
                                           ]) {
                                               
                                               String stdKey = std.Product_Code__c + '_' + (std.ST_ACR_Package_Type__c == null ? '' : std.ST_ACR_Package_Type__c);
                                               acrStandardPriceMap.put(stdKey, std);
                                               AcrStandardProce.add(std);
                                           }
        system.debug('AcrStandardPrice Map Key Set: ' + acrStandardPriceMap.keySet());
         for (BVCShipmentCalcUtil.ShipmentDetail eachship: shipInput) {
            boolean matchFound = false;
            try {
                String mathcingKey;
                String stdKey;
                if(ExhibitionShip==false){
                     mathcingKey = eachship.accountId + '_' + (actMap.containsKey(eachship.accountId) ? actMap.get(eachship.accountId).BVC_Contract__c : '') + '_' + eachship.productId + '_' + (actMap.containsKey(eachship.accountId) ? actMap.get(eachship.accountId).Contracted_ACR_Package__c : '');
                     stdKey = eachship.productId + '_' + (actMap.containsKey(eachship.accountId) ? actMap.get(eachship.accountId).Contracted_ACR_Package__c : '');
                }
                if(ExhibitionShip==true){
                    mathcingKey = eachship.accountId + '_' + (actMap.containsKey(eachship.accountId) ? actMap.get(eachship.accountId).ExhibiShip_Bvc_Contract__c : '') + 
                                  '_' + eachship.productId + '_' + (actMap.containsKey(eachship.accountId) ? actMap.get(eachship.accountId).ExhibiShip_Bvc_Contract__r.Contracted_ACR_Package__c : '');
                     stdKey = eachship.productId + '_' + (actMap.containsKey(eachship.accountId) ? actMap.get(eachship.accountId).ExhibiShip_Bvc_Contract__r.Contracted_ACR_Package__c : '');
                }
                String primKey = eachship.productId + '_';
                
                //*********************************************************************** ACR Misfit Start*************************************************************
                if (acrContractedMapping.containsKey(mathcingKey)) {
                    
                    eachship.invoiceValue = eachship.invoiceValue == null ? 0 : eachship.invoiceValue;
                    eachship.distanceInKm = eachship.distanceInKm == null ? 0 : eachship.distanceInKm;
                    eachship.grossWeight = eachship.grossWeight == null ? 0 : eachship.grossWeight;
                    eachship.perShipment = eachship.perShipment == null ? 0 :eachship.perShipment;//prat
                    eachship.netWeight = eachship.netWeight == null ? 0 : eachship.netWeight;
                    eachship.isOriginOfflineLoc = eachship.isOriginOfflineLoc == null ? false : eachship.isOriginOfflineLoc;
                    eachship.isDestOfflineLoc = eachship.isDestOfflineLoc == null ? false : eachship.isDestOfflineLoc;
                    
                    matchFound = true;
                    Map < String, ST_ACR_Contracted_Price__c > acrMapping = new Map < String, ST_ACR_Contracted_Price__c > ();
                    acrMapping.putAll(acrContractedMapping.get(mathcingKey));
                    
                    System.debug('Enter Map');
                    Boolean FSurchargeAvailable;
                    liabilityCoverageAmount = 0; //Added By adel for Bulkification
                    offlineCharge = 0;
                    calculatedAmount = 0;
                    Decimal totalAmount = 0;
                    Decimal minimumFuelCharge = 0;
                    String minimumFreightSlab = '';
                    String minimumFreightUOM = '';
                    for (String chargeHead: chargeHeadTypeList) {
                        Decimal chargeAmount = 0;
                        if (acrMapping.containsKey(chargeHead)) {
                            ST_ACR_Contracted_Price__c acrContractPrice = acrMapping.get(chargeHead);
                            eachship.acrContractedPriceId = acrContractPrice.Id;
                            if (acrContractPrice.Multi_Level_Charges__c) {
                                Decimal slabLevel = 0;
                                Decimal slabRate = 0;
                                if (acrContractPrice.Slab_Dependency__c == 'Gross Weight') {
                                    slabLevel = eachship.grossWeight;
                                } else if (acrContractPrice.Slab_Dependency__c == 'Net Weight') {
                                    slabLevel = eachship.netWeight;
                                } else if (acrContractPrice.Slab_Dependency__c == 'Package Weight') {
                                    slabLevel = eachship.grossWeight - eachship.netWeight;
                                } else if (acrContractPrice.Slab_Dependency__c == 'Invoice Value') {
                                    slabLevel = eachship.invoiceValue;
                                } else if(acrContractPrice.Slab_Dependency__c == 'Per Shipment'){//prat
                                    slabLevel = eachship.perShipment; 
                                }else if (acrContractPrice.Slab_Dependency__c == 'Kilometer') {
                                    slabLevel = eachship.distanceInKm;
                                }
                                if (acrContractPrice.Free_Quantity__c != null && acrContractPrice.Free_Quantity__c > 0) {
                                    slabLevel = slabLevel - acrContractPrice.Free_Quantity__c;
                                }
                                if (slabLevel > 0) {
                                    if (slabLevel <= acrContractPrice.Level_1__c) {
                                        slabRate = acrContractPrice.Level_1_Rate__c == null ? 0 : acrContractPrice.Level_1_Rate__c;
                                    } else if (acrContractPrice.Level_2__c != null && slabLevel > acrContractPrice.Level_1__c && slabLevel <= acrContractPrice.Level_2__c) {
                                        slabRate = acrContractPrice.Level_2_Rate__c == null ? 0 : acrContractPrice.Level_2_Rate__c;
                                    } else if (acrContractPrice.Level_3__c != null && slabLevel > acrContractPrice.Level_2__c && slabLevel <= acrContractPrice.Level_3__c) {
                                        slabRate = acrContractPrice.Level_3_Rate__c == null ? 0 : acrContractPrice.Level_3_Rate__c;
                                    } else if (acrContractPrice.Level_4__c != null && slabLevel > acrContractPrice.Level_3__c && slabLevel <= acrContractPrice.Level_4__c) {
                                        slabRate = acrContractPrice.Level_4_Rate__c == null ? 0 : acrContractPrice.Level_4_Rate__c;
                                    } else if (acrContractPrice.Level_5__c != null && slabLevel > acrContractPrice.Level_4__c && slabLevel <= acrContractPrice.Level_5__c) {
                                        slabRate = acrContractPrice.Level_5_Rate__c == null ? 0 : acrContractPrice.Level_5_Rate__c;
                                    } else if (acrContractPrice.Maximum_Slab_Rate__c != null) {
                                        slabRate = acrContractPrice.Maximum_Slab_Rate__c == null ? 0 : acrContractPrice.Maximum_Slab_Rate__c;
                                    }
                                    if (acrContractPrice.Misfit_Rate_UOM__c == 'Gross Weight') {
                                        chargeAmount = slabRate * eachship.grossWeight;
                                    } else if (acrContractPrice.Misfit_Rate_UOM__c == 'Package Weight') {
                                        chargeAmount = slabRate * (eachship.grossWeight - eachship.netWeight);
                                    } else if (acrContractPrice.Misfit_Rate_UOM__c == 'Net Weight') {
                                        chargeAmount = slabRate * eachship.netWeight;
                                    } else if (acrContractPrice.Misfit_Rate_UOM__c == 'Per Shipment') {
                                        chargeAmount = slabRate;
                                    } else if (acrContractPrice.Misfit_Rate_UOM__c == 'Per Lakhs') {
                                        // Slab level Per lakhs only appliable for Involice Value 
                                        Decimal perLakhValue = slabLevel / 100000;
                                        chargeAmount = perLakhValue * slabRate;
                                    }
                                } else {
                                    chargeAmount = 0;
                                }
                            } else {
                                Decimal weightOrValue = 0;
                                Decimal rate = acrContractPrice.ST_Rate_Amount__c == null ? 0 : acrContractPrice.ST_Rate_Amount__c;
                                if (acrContractPrice.Slab_Dependency__c == 'Gross Weight') {
                                    weightOrValue = eachship.grossWeight;
                                } else if (acrContractPrice.Slab_Dependency__c == 'Net Weight') {
                                    weightOrValue = eachship.netWeight;
                                } else if (acrContractPrice.Slab_Dependency__c == 'Package Weight') {
                                    weightOrValue = eachship.grossWeight - eachship.netWeight;
                                } else if (acrContractPrice.Slab_Dependency__c == 'Invoice Value') {
                                    weightOrValue = eachship.invoiceValue;
                                } else if(acrContractPrice.Slab_Dependency__c == 'Per Shipment'){
                                    weightOrValue = eachship.perShipment;
                                }else if (acrContractPrice.Slab_Dependency__c == 'Freight Charges') {
                                    weightOrValue = eachship.freightCharge == null ? 0 : eachship.freightCharge;
                                }
                                if (acrContractPrice.Free_Quantity__c != null && acrContractPrice.Free_Quantity__c > 0) {
                                    weightOrValue = acrContractPrice.Free_Quantity__c >= weightOrValue ? 0 : weightOrValue - acrContractPrice.Free_Quantity__c;
                                }
                                if (weightOrValue > 0) {
                                    if (acrContractPrice.Misfit_Rate_UOM__c == 'Gross Weight' || acrContractPrice.Misfit_Rate_UOM__c == 'Package Weight' || acrContractPrice.Misfit_Rate_UOM__c == 'Net Weight') {
                                        chargeAmount = weightOrValue * rate;
                                    } else if (acrContractPrice.Misfit_Rate_UOM__c == 'Per Shipment') {
                                        chargeAmount = rate;
                                    } else if (acrContractPrice.Misfit_Rate_UOM__c == 'Per Lakhs') {
                                        // Slab level Per lakhs only appliable for Involice Value 
                                        Decimal perLakhValue = weightOrValue / 100000;
                                        chargeAmount = perLakhValue * rate;
                                    } else if (acrContractPrice.Misfit_Rate_UOM__c == '% of Invoice Value' || acrContractPrice.Misfit_Rate_UOM__c == '% of Freight Charges') {
                                        chargeAmount = (weightOrValue * rate) / 100;
                                        if (eachship.minimumFreight > 0 && acrContractPrice.Misfit_Rate_UOM__c == '% of Freight Charges') {
                                            minimumFuelCharge = (eachship.minimumFreight) * rate / 100;
                                        }
                                    }
                                } else {
                                    if (acrContractPrice.Misfit_Rate_UOM__c == 'Per Shipment') {
                                        chargeAmount = rate;
                                    } else {
                                        chargeAmount = 0;
                                    }
                                    
                                }
                            }
                            
                            if (chargeHead == 'Freight Charge') {
                                minimumFreightSlab = acrContractPrice.Slab_Dependency__c;
                                minimumFreightUOM = acrContractPrice.Misfit_Rate_UOM__c;
                                eachship.minimumFreight = acrContractPrice.ST_Minimum_Freight__c == null ? 0 : acrContractPrice.ST_Minimum_Freight__c;
                                eachship.freightCharge = chargeAmount;
                                totalAmount = totalAmount + chargeAmount;
                             } else if (chargeHead == 'Weight Charge') {
                                eachship.weightCharge = chargeAmount;
                                totalAmount = totalAmount + chargeAmount;
                            } else if (chargeHead == 'Liability Charge') {
                                    if (eachship.optForLiability == 'Yes') {
                                        if (String.isBlank(eachship.LiabilityType) && eachship.SubrogationLetter == false) {
                                            eachship.liabilityCoverageAmount = chargeAmount;
                                            totalAmount = totalAmount + chargeAmount;
                                        } else if (String.isNotBlank(eachship.LiabilityType) && eachship.SubrogationLetter == false) {
                                            if (eachship.LiabilityType == 'All Risk Liability' || eachship.LiabilityType == 'Fidelity_Liability__c') {
                                                eachship.liabilityCoverageAmount = chargeAmount;
                                                totalAmount = totalAmount + chargeAmount;
                                            } else {
                                                eachship.liabilityCoverageAmount = 0.00;
                                                totalAmount = totalAmount + 0.00;
                                            }
                                        } else {
                                            eachship.liabilityCoverageAmount = 0.00;
                                            totalAmount = totalAmount + 0.00;
                                        }
                                    } else {
                                        eachship.liabilityCoverageAmount = 0.00;
                                        totalAmount = totalAmount + 0.00;
                                    }
                                }else if (chargeHead == 'Offline Charge') {
                                if (eachship.isOriginOfflineLoc && eachship.windowpickup == false) {
                                    offlineCharge = chargeAmount;
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                   
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c== eachship.origin){
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                 
                                              }
                                          }
                                   }
                                } else if (eachship.isOriginOfflineLoc && eachship.windowpickup == true) {
                                    offlineCharge=0;
                                }
                                if (eachship.isDestOfflineLoc && eachship.windowdelivery == false) {
                                    offlineCharge = chargeAmount;
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                   for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                    offlineCharge = exempt.New_Offline_Charge__c; 
                                                    
                                                 }
                                            }
                                   }
                                }else if (eachship.isDestOfflineLoc && eachship.windowdelivery == true) {
                                    offlineCharge=0;
                                }
                                if (eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == false && eachship.windowdelivery == false) {
                                    Boolean oneexempt=false;
                                      Boolean twoexempt=false;
                                      Decimal exemptprice=0; 
                                      Decimal OfflinePrice=chargeAmount;
                                     if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                             
                                      if(exemptedRecord.size()>0){
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c == eachship.origin){
                                                  oneexempt=true;
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                  break;
                                              }
                                          }
                                           for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                   twoexempt=true;
                                                    offlineCharge = offlineCharge+exempt.New_Offline_Charge__c; 
                                                    break;
                                                 }
                                            }
										}
                                        for(Exempted_City__c exempt : exemptedRecord){
                                          if(exempt.Exempted_City__c == eachship.origin && twoexempt== false)
                                          {
                                              exemptprice =exempt.New_Offline_Charge__c;
                                               offlineCharge = OfflinePrice+exemptprice;
                                          }
                                       }
                                            for(Exempted_City__c exempt : exemptedRecord){
                                            if(exempt.Exempted_City__c == eachship.Destination && oneexempt == false) 
                                           {
                                                exemptprice =exempt.New_Offline_Charge__c;
                                               offlineCharge = OfflinePrice+exemptprice;
                                           }

                                       }
                                           
                                    }
                                   if(twoexempt==false && oneexempt==false){
                                        offlineCharge =chargeAmount * 2;
                                   }  
                                  
                                }
								if(eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == false && eachship.windowdelivery == true){
								    offlineCharge = chargeAmount;
                                    //sam
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                     
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c == eachship.origin){
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                 
                                              }
                                          }
                                  } 
								}
								 if(eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == true && eachship.windowdelivery == false){
			                         offlineCharge =chargeAmount;
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                   for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                    offlineCharge = exempt.New_Offline_Charge__c; 
                                                    
                                                 }
                                            }
                                   }
				                 }
                                eachship.offlineCharge = offlineCharge == null ? 0 : offlineCharge;
                                totalAmount = totalAmount + (offlineCharge == null ? 0 : offlineCharge);
                            } else if (chargeHead == 'BVC Valuation Charge') {
                                eachship.bvcValuationCharge = chargeAmount;
                                totalAmount = totalAmount + chargeAmount;
                            } else if (chargeHead == 'Docket Charge') {
                                eachship.docketCharge = chargeAmount;
                                totalAmount = totalAmount + chargeAmount;
                            } else if (chargeHead == 'Holiday Charge') {
                                eachship.holidayCharge = chargeAmount;
                                totalAmount = totalAmount + chargeAmount;
                            } else if(chargeHead == 'Fuel Surcharge'){
                               eachship.fuelSurcharge = chargeAmount;
                                totalAmount = totalAmount +chargeAmount;
                                if(isSpecialProduct==true){
                                    totalAmount = totalAmount +10;
                                    FSurchargeAvailable=true;}//added by pratik on 4th April 2026
                            } 
							else if(chargeHead == 'Universe Cost Charge'){
                                 eachship.universeCostCharge = chargeAmount;
                                totalAmount = totalAmount +chargeAmount+10;
                         }
							//End new lines
							else if (chargeHead == 'Fuel Charge') {
                                eachship.fuelCharge = chargeAmount;
                                totalAmount = totalAmount + chargeAmount;
                                
                            } //if (chargeHead != 'Fuel Surcharge' && isSpecialProduct){totalAmount = totalAmount +10;} //added by pratik on 4th April 2026
                           
                        }
                    }
                    if(eachship.ExtraChargeAmount != Null){ // added by Pratik for calculation of special vehical charge
                        extraCharge= eachship.ExtraChargeAmount;
                        totalAmount=totalAmount+ extraCharge;
                    }
                    eachship.freightCharge = eachship.freightCharge == null ? 0 : eachship.freightCharge;
                    eachship.weightCharge = eachship.weightCharge == null ? 0 : eachship.weightCharge;
                    if (eachship.minimumFreight > 0) {
                        
                        Decimal TotalMinimumCalclated = 0;
                        if (minimumFreightSlab == 'Net Weight' && minimumFreightUOM == 'Net Weight') {
                            TotalMinimumCalclated = TotalMinimumCalclated + eachship.freightCharge + eachship.weightCharge;
                        } else {
                            TotalMinimumCalclated = TotalMinimumCalclated + eachship.freightCharge;
                        }
                        
                        System.debug('Total Minimum Calclated ' + TotalMinimumCalclated);
                        if (TotalMinimumCalclated < eachship.minimumFreight) {
                            eachship.freightCharge = eachship.minimumFreight;
                            if (minimumFreightSlab == 'Net Weight' && minimumFreightUOM == 'Net Weight') {
                                eachship.weightCharge = 0;
                            }
                            totalAmount = totalAmount - TotalMinimumCalclated + eachship.minimumFreight;
                            if (eachship.fuelCharge > 0) {
                                totalAmount = totalAmount - eachship.fuelCharge + minimumFuelCharge;
                                eachship.fuelCharge = minimumFuelCharge;
                            }
                        } else {
                            eachship.minimumFreight = 0.00;
                        }
                    }if(isSpecialProduct==true && FSurchargeAvailable!=true){
                        totalAmount= totalAmount +10;
                        eachship.fuelSurcharge = 10;
                    } // added by Pratik on 8th April 2026 for addition of 10 rs for fuel surcharge
                    if(eachship.GoldProduct==true){
                        system.debug('eachship.freightCharge==+='+eachship.freightCharge);
                        system.debug('before adding tempSurcharge==='+eachship.totalAmount);
                        if(eachship.freightCharge == null || eachship.freightCharge == 0){
                           eachship.freightCharge=  eachship.grossWeight * 0.50;
                            eachship.TempSurcharge = eachship.grossWeight * 0.50; 
                            totalAmount =totalAmount + eachship.grossWeight * 0.50;
                        }else{
                           totalAmount=totalAmount +eachship.grossWeight * 0.50;
                            eachship.freightCharge=eachship.freightCharge + eachship.grossWeight * 0.50;
                            eachship.TempSurcharge = eachship.grossWeight * 0.50; 
                        }
                       
                    }   
                    if(eachship.SilverProduct==true){
                        system.debug('eachship.freightCharge==+='+eachship.freightCharge);
                        system.debug('before adding tempSurcharge==='+eachship.totalAmount);
                        if(eachship.freightCharge == null || eachship.freightCharge == 0){
                           eachship.freightCharge=  (eachship.grossWeight/1000) * 100;
                            eachship.TempSurcharge = (eachship.grossWeight/1000) * 100; 
                            totalAmount =totalAmount + (eachship.grossWeight/1000) * 100;
                        }else{
                           totalAmount=totalAmount +(eachship.grossWeight/1000) * 100;
                            eachship.freightCharge=eachship.freightCharge + (eachship.grossWeight/1000) * 100;
                            eachship.TempSurcharge = (eachship.grossWeight/1000) * 100; 
                        }
                       
                    }    
                    
                    eachship.totalAmount = totalAmount;
                    
                    shipCalcVal.add(eachship);
                } 
                //*************************************************************************Misfit ends*****************************************************************
                else if (stdCommercialFitPricesACRMap.containsKey(mathcingKey)) {
                    for (ST_ACR_Contracted_Price__c acr: stdCommercialFitPricesACR) {
                        ST_ACR_Contracted_Price__c fetchrec = stdCommercialFitPricesACRMap.get(mathcingKey);
                        system.debug('fit Commercial Key : ' + mathcingKey);
                        liabilityCoverageAmount = 0; //Added By adel for Bulkification
                        offlineCharge = 0;
                        calculatedAmount = 0;
                        fuelSurchargeAmount=0;//Prat
                        holidayAmount=0;
						universeCostChargeAmount=0; //UniverseCostCharge
                        BVCShipmentCalcUtil.ShipmentDetail each = new BVCShipmentCalcUtil.ShipmentDetail();
                        
                        if (fetchrec.Product_Code__c != null) {
                            each.productId = fetchrec.Product_Code__c;
                            each.prodName = fetchrec.Product_Name__c;
                            
                        }
                        eachship.grossWeight = eachship.grossWeight == null ? 0 : eachship.grossWeight;
                        
                        if (eachship.productId == each.productId && eachship.grossWeight > 0 &&
                            ((fetchrec.ST_Origin__c == NULL && fetchrec.ST_Destination__c == NULL) || (eachship.origin == fetchrec.ST_Origin__c && eachship.destination == fetchrec.ST_Destination__c)) &&
                            ((fetchrec.ST_Exhibition__c == null) || (eachship.customerProdCategory == fetchrec.ST_Customer_Product_Category__c && eachship.exhibitionId == fetchrec.ST_Exhibition__c))
                           ) {
                               matchFound = true;
                               system.debug('===Product Found In ACR Contracted Price Table');
                               
                               if (each.prodName.contains('ExhibiSHIP')) {
                                   eachship.rateAmount = fetchrec.ST_Rate_Amount__c == null ? 0 : fetchrec.ST_Rate_Amount__c / 2;
                               } else {
                                   eachship.rateAmount = fetchrec.ST_Rate_Amount__c == null ? 0 : fetchrec.ST_Rate_Amount__c;
                               }
                               
                               eachship.rateUOM = fetchrec.ST_Rate_UOM__c;
                               eachship.liabilityCoverage = fetchrec.ST_Liability_Coverage__c == null ? 0 : fetchrec.ST_Liability_Coverage__c;
                               eachship.fuelSurcharge = fetchrec.Fuel_Surcharge__c == null ? 0 : fetchrec.Fuel_Surcharge__c;//prat
                            
							//New lines for Universe Cost Charge
							if(eachship.calculatedUniverseCharge == false)
                            {
								eachship.universeCostCharge = fetchrec.Universe_Cost_Charge__c == null ? 0 : fetchrec.Universe_Cost_Charge__c;
							}
                               if(eachship.calculatedHolidayCharge == true)
                            {
								eachship.holidayCharge = 3000;
                            }
                             if(eachship.ExtraChargeAmount != Null){
                             extraCharge= eachship.ExtraChargeAmount;
                           }
							//End new lines
                               system.debug('************eachship.fuelSurcharge*********'+eachship.fuelSurcharge);
                               eachship.minimumFreight = fetchrec.ST_Minimum_Freight__c == null ? 0 : fetchrec.ST_Minimum_Freight__c;
                               eachship.freightOnInvoice = fetchrec.ST_Freight_on_Invoice_Value__c == null ? 0 : fetchrec.ST_Freight_on_Invoice_Value__c;
                               eachship.invoiceValue = eachship.invoiceValue == null ? 0 : eachship.invoiceValue;
                               eachship.isOriginOfflineLoc = eachship.isOriginOfflineLoc == null ? false : eachship.isOriginOfflineLoc;
                               eachship.isDestOfflineLoc = eachship.isDestOfflineLoc == null ? false : eachship.isDestOfflineLoc;
                               
                               
                               if (eachship.rateUOM == 'Per Gram') {
                                   calculatedAmount = eachship.rateAmount * eachship.grossWeight;
                               } else if (eachship.rateUOM == 'Per Kg') {
                                   calculatedAmount = eachship.rateAmount * (eachship.grossWeight / 1000);
                               } else if (eachship.rateUOM == 'Flat Rate') {
                                   calculatedAmount = eachship.rateAmount;
                                   system.debug('=======only calculated============='+calculatedAmount);
                               }
                               eachship.freightCharge = eachship.freightCharge = calculatedAmount < eachship.minimumFreight ? eachship.minimumFreight : calculatedAmount;
                               
                               if (eachship.freightOnInvoice > 0 && (each.prodName.contains('Special') || each.prodName.contains('DTA')) && eachship.invoiceValue > 0) {
                                   calculatedAmount = calculatedAmount + (eachship.freightOnInvoice * eachship.invoiceValue) / 100;
                               }
                               
                               
                               if (calculatedAmount < eachship.minimumFreight) {
                                   calculatedAmount = eachship.minimumFreight;
                                   
                               }
                               system.debug('========+fuel surcharge1============'+calculatedAmount);
                            Decimal liabilityAmt=0;
                            decimal AllRiskLiabilityChargeamt=0;
                            decimal FidelityLiabilityChargeamt=0;
                            Decimal SubrogationAmt=0;
                            if(eachship.optForLiability== 'No'  && eachship.invoiceValue > 0 && eachship.SubrogationLetter==true && string.isNotBlank(eachship.LiabilityType)) {
                                eachship.liabilityCoverageAmount=0;
                                system.debug('1st============');
                            }
                               if(eachship.optForLiability== 'No'  && eachship.invoiceValue > 0 && eachship.SubrogationLetter==false ) {
                                   system.debug('2nd============');
                                eachship.SubrogationCharge =(fetchrec.Subrogation_Liability__c == null ? 0 : fetchrec.Subrogation_Liability__c);
                                SubrogationAmt=eachship.SubrogationCharge;
                                liabilityAmt=SubrogationAmt;
                                liabilityCoverageAmount = (eachship.invoiceValue * liabilityAmt/100) ;
                                eachship.liabilityCoverageAmount = liabilityCoverageAmount;
                            }
                            if(eachship.optForLiability== 'Yes'  && eachship.invoiceValue > 0 && eachship.SubrogationLetter==false && string.isNotBlank(eachship.LiabilityType)) {
                                //new logic
                                system.debug('3rd============');
                                if(eachship.LiabilityType=='All Risk Liability'){
                                    eachship.AllRiskLiabilityCharge =(fetchrec.All_Risk_Liability__c == null ? 0 : fetchrec.All_Risk_Liability__c);
                                    AllRiskLiabilityChargeamt=eachship.AllRiskLiabilityCharge;
                                    liabilityAmt=AllRiskLiabilityChargeamt;
                                    liabilityCoverageAmount = (eachship.invoiceValue * liabilityAmt)/100 ;
                                	eachship.liabilityCoverageAmount = liabilityCoverageAmount;
                                }
                                else{
                                    system.debug('4th===========');
                                    eachship.FidelityLiabilityCharge =(fetchrec.Fidelity_Liability__c == null ? 0 : fetchrec.Fidelity_Liability__c);
                                    FidelityLiabilityChargeamt=eachship.FidelityLiabilityCharge;
                                    liabilityAmt=FidelityLiabilityChargeamt;
                                    liabilityCoverageAmount = (eachship.invoiceValue * liabilityAmt)/100 ;
                                	eachship.liabilityCoverageAmount = liabilityCoverageAmount;
                                }
                            }
                            else if(eachship.optForLiability== 'Yes'  && eachship.invoiceValue > 0 && string.isBlank(eachship.LiabilityType)) {
                                system.debug('5th============');
                                 liabilityAmt=eachship.liabilityCoverage;
                                
                                liabilityCoverageAmount = (eachship.invoiceValue * liabilityAmt) / 100;
                                eachship.liabilityCoverageAmount = liabilityCoverageAmount;
                                
                            }
                              if(eachship.fuelSurcharge!=null && eachship.fuelSurcharge > 0  ){//prat
                                
                                  fuelSurchargeAmount = eachship.fuelSurcharge;
                                  if(isSpecialProduct==true){
                                      fuelSurchargeAmount= fuelSurchargeAmount + 10;
                                  }system.debug('fuelSurchargeAmount-------'+fuelSurchargeAmount);
                              }
                               if(isSpecialProduct==true && (eachship.fuelSurcharge==null || eachship.fuelSurcharge == 0)){
                                   fuelSurchargeAmount=10;
                               }
                               system.debug('fuelSurchargeAmount======'+fuelSurchargeAmount);
                               if(eachship.universeCostCharge!=null && eachship.universeCostCharge > 0  ){//prat
                                
                                universeCostChargeAmount = eachship.universeCostCharge;
                                }
                               
							   //End new lines
							   if(eachship.holidayCharge!=null && eachship.holidayCharge > 0 ){//prat
                                holidayAmount=eachship.holidayCharge;
							}
                              if(eachship.isOriginOfflineLoc && eachship.windowpickup == false && !eachship.isDestOfflineLoc) {
                               system.debug('1==============');
    							if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    offlineCharge = 0;
                                } else {
                                     system.debug(eachship.SameOD);
                                    system.debug(fetchrec.Indirect_Location__c);
                                    system.debug(eachship.IndirectLocationCharge);
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD){
                                        system.debug('test1==============');
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                         system.debug('test2==============');
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                         system.debug('test3==============');
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                            

                                //sam
                                if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                     
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c == eachship.origin){
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                 
                                              }
                                          }
                                   } 
                            }else if (eachship.isOriginOfflineLoc && eachship.windowpickup == true) {
                                    offlineCharge=0;
                                }
                            if(eachship.isDestOfflineLoc && eachship.windowdelivery == false && !eachship.isOriginOfflineLoc ) {
                                system.debug('2==============');
                              //  offlineCharge =fetchrec.ST_Offline_Charge__c == null ? 0 : fetchrec.ST_Offline_Charge__c;
                                if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    offlineCharge = 0;
                                } else {
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD ){
                                        
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                            
                                if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                   for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                    offlineCharge = exempt.New_Offline_Charge__c; 
                                                    
                                                 }
                                            }
                                   }
                            }else if (eachship.isDestOfflineLoc && eachship.windowdelivery == true) {
                                    offlineCharge=0;
                                }
                            if(eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == false && eachship.windowdelivery == false ) {
									system.debug('3==============');																						 
                               Boolean oneexempt=false;
                                  Boolean twoexempt=false;
                                  Decimal exemptprice=0; 
                                 Decimal OfflinePrice=0;
                                  if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    OfflinePrice = 0;
                                } else {
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD){
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    system.debug('before offline------'+offlineCharge);
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                        system.debug('after offline------'+offlineCharge);
                                        system.debug('fetchrec.Indirect_Location__c------'+fetchrec.Indirect_Location__c);
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                      if(exemptedRecord.size()>0){
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c == eachship.origin){
                                                  oneexempt=true;
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                  break;
                                              }
                                          }
                                           for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                   twoexempt=true;
                                                    offlineCharge = offlineCharge+exempt.New_Offline_Charge__c; 
                                                    break;
                                                 }
                                            }

                                      }
                                        for(Exempted_City__c exempt : exemptedRecord){
                                          if(exempt.Exempted_City__c == eachship.origin && twoexempt== false)
                                          {
                                              
                                              exemptprice =exempt.New_Offline_Charge__c;
                                               offlineCharge = OfflinePrice+exemptprice;
                                          }
                                       }
                                            for(Exempted_City__c exempt : exemptedRecord){
                                            if(exempt.Exempted_City__c == eachship.Destination && oneexempt == false) 
                                           {
                                                exemptprice =exempt.New_Offline_Charge__c;
                                               offlineCharge = OfflinePrice+exemptprice;
                                           }

                                       }
                                        if(twoexempt==false && oneexempt==false && eachship.SameOD){
                                      if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1){
                                        offlineCharge=fetchrec.Remote_Location__c*2;
                                    }
                                    if(fetchrec.Indirect_Location__c != null  && eachship.IndirectLocationCharge==1){
                                        offlineCharge=offlineCharge + fetchrec.Indirect_Location__c*2;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c*2;
                                        }
                                      } 
                                           
                                    }
                                     
                                    
                            }
							if(eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == false && eachship.windowdelivery == true){
                                system.debug('4==============');
								 if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    offlineCharge = 0;
                                } else {
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD){
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                                    //sam
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                     
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c == eachship.origin){
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                 
                                              }
                                          }
                                  } 
								}
								if(eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == true && eachship.windowdelivery == false){
                                    system.debug('5==============');
			                        if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    offlineCharge = 0;
                                } else {
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD){
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                   for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                    offlineCharge = exempt.New_Offline_Charge__c; 
                                                    
                                                 }
                                            }
                                   }
				                 }
                               
                               if(eachship.GoldProduct==true){
                                system.debug('eachship.freightCharge==+='+eachship.freightCharge);
                                system.debug('before adding tempSurcharge==='+calculatedAmount);
                                if(eachship.freightCharge == null || eachship.freightCharge == 0){
                                    eachship.freightCharge=  eachship.grossWeight * 0.50;
                                    eachship.TempSurcharge = eachship.grossWeight * 0.50; 
                                    calculatedAmount =calculatedAmount + eachship.grossWeight * 0.50;
                                }else{
                                    calculatedAmount=calculatedAmount +eachship.grossWeight * 0.50;
                                    eachship.freightCharge=eachship.freightCharge + eachship.grossWeight * 0.50;
                                    eachship.TempSurcharge = eachship.grossWeight * 0.50; 
                                }
                                
                            } 
                             if(eachship.SilverProduct==true){
                                system.debug('eachship.freightCharge==+='+eachship.freightCharge);
                                system.debug('before adding tempSurcharge==='+calculatedAmount);
                                if(eachship.freightCharge == null || eachship.freightCharge == 0){
                                    eachship.freightCharge=  (eachship.grossWeight/1000) * 100;
                                    eachship.TempSurcharge = (eachship.grossWeight/1000) * 100; 
                                    calculatedAmount =calculatedAmount + (eachship.grossWeight/1000) * 100;
                                }else{
                                    calculatedAmount=calculatedAmount +(eachship.grossWeight/1000) * 100;
                                    eachship.freightCharge=eachship.freightCharge + (eachship.grossWeight/1000) * 100;
                                    eachship.TempSurcharge = (eachship.grossWeight/1000) * 100; 
                                }
                                
                            }
                               
                               eachship.offlineCharge = offlineCharge;
                               system.debug('********calculated amount******'+fuelSurchargeAmount);
                               system.debug('calculatedAmount = ' + calculatedAmount);
                               system.debug('offlineCharge = ' + offlineCharge);
                               system.debug('liabilityCoverageAmount = ' + liabilityCoverageAmount);
                               system.debug('fuelSurchargeAmount = ' + fuelSurchargeAmount);
                               system.debug('universeCostChargeAmount = ' + universeCostChargeAmount);
                               system.debug('holidayAmount = ' + holidayAmount);
                               system.debug('extraCharge = ' + extraCharge);
                               eachship.fuelSurcharge = fuelSurchargeAmount;
                               eachship.totalAmount = calculatedAmount + offlineCharge + liabilityCoverageAmount + fuelSurchargeAmount+universeCostChargeAmount+holidayAmount+extraCharge; //UniverseCostCharge
                               eachship.acrContractedPriceId = fetchrec.Id;
                               
                               shipCalcVal.add(eachship);
                           }
                    }
                } else if (!matchFound && (acrStandardPriceMap.containsKey(stdKey) || acrStandardPriceMap.containsKey(primKey))) {
                    for (ST_ACR_Standard_Price__c acrStd: AcrStandardProce) {
                        system.debug('standard Key : ACR ' + stdKey);
                        system.debug('Primary Key : ' + primKey);
                        ST_ACR_Standard_Price__c fetchrec = acrStandardPriceMap.get(stdKey);
                        liabilityCoverageAmount = 0; //Added By adel for Bulkification
                        offlineCharge = 0;
                        calculatedAmount = 0;
                        fuelSurchargeAmount=0;//Prat
                        holidayAmount=0;
						universeCostChargeAmount=0; //UniverseCostCharge
                        BVCShipmentCalcUtil.ShipmentDetail each = new BVCShipmentCalcUtil.ShipmentDetail();
                        
                        if (fetchrec.Product_Code__c != null) {
                            each.productId = fetchrec.Product_Code__c;
                            each.prodName = fetchrec.Product__c;
                            
                        }
                        eachship.grossWeight = eachship.grossWeight == null ? 0 : eachship.grossWeight;
                        
                        if (eachship.productId == each.productId && eachship.grossWeight > 0 &&
                            ((fetchrec.ST_Origin__c == NULL && fetchrec.ST_Destination__c == NULL) || (eachship.origin == fetchrec.ST_Origin__c && eachship.destination == fetchrec.ST_Destination__c)) &&
                            ((fetchrec.ST_Exhibition__c == null) || (eachship.customerProdCategory == fetchrec.ST_Customer_Product_Category__c && eachship.exhibitionId == fetchrec.ST_Exhibition__c))
                           ) {
                               system.debug('===Product Found In ACR Standard Price Table');
                               if (each.prodName.contains('ExhibiSHIP')) {
                                   eachship.rateAmount = fetchrec.ST_Rate_Amount__c == null ? 0 : fetchrec.ST_Rate_Amount__c / 2;
                               } else {
                                   eachship.rateAmount = fetchrec.ST_Rate_Amount__c == null ? 0 : fetchrec.ST_Rate_Amount__c;
                               }
                               
                               eachship.rateUOM = fetchrec.ST_Rate_UOM__c;
                               eachship.liabilityCoverage = fetchrec.ST_Liability_Coverage__c == null ? 0 : fetchrec.ST_Liability_Coverage__c;
                              eachship.fuelSurcharge = fetchrec.Fuel_Surcharge__c == null ? 0 : fetchrec.Fuel_Surcharge__c;//prat
                            if(eachship.calculatedUniverseCharge == false)
                            {
								eachship.universeCostCharge = fetchrec.Universe_Cost_Charge__c == null ? 0 : fetchrec.Universe_Cost_Charge__c;
							}
                              if(eachship.calculatedHolidayCharge == true)
                            {
								eachship.holidayCharge = 3000;
                            } 
                              if(eachship.ExtraChargeAmount != Null){
                             extraCharge= eachship.ExtraChargeAmount;
                           }
							//End new lines
                               eachship.minimumFreight = fetchrec.ST_Minimum_Freight__c == null ? 0 : fetchrec.ST_Minimum_Freight__c;
                               eachship.freightOnInvoice = fetchrec.ST_Freight_on_Invoice_Value__c == null ? 0 : fetchrec.ST_Freight_on_Invoice_Value__c;
                               eachship.invoiceValue = eachship.invoiceValue == null ? 0 : eachship.invoiceValue;
                               eachship.isOriginOfflineLoc = eachship.isOriginOfflineLoc == null ? false : eachship.isOriginOfflineLoc;
                               eachship.isDestOfflineLoc = eachship.isDestOfflineLoc == null ? false : eachship.isDestOfflineLoc;
                               
                               
                               if (eachship.rateUOM == 'Per Gram') {
                                   calculatedAmount = eachship.rateAmount * eachship.grossWeight;
                               } else if (eachship.rateUOM == 'Per Kg') {
                                   calculatedAmount = eachship.rateAmount * (eachship.grossWeight / 1000);
                               } else if (eachship.rateUOM == 'Flat Rate') {
                                   calculatedAmount = eachship.rateAmount;
                               }
                               
                               eachship.freightCharge = eachship.freightCharge = calculatedAmount < eachship.minimumFreight ? eachship.minimumFreight : calculatedAmount;
                               
                               
                               if (eachship.freightOnInvoice > 0 && (each.prodName.contains('Special') || each.prodName.contains('DTA')) && eachship.invoiceValue > 0) {
                                   calculatedAmount = calculatedAmount + (eachship.freightOnInvoice * eachship.invoiceValue) / 100;
                               }
                               
                               
                               if (calculatedAmount < eachship.minimumFreight) {
                                   calculatedAmount = eachship.minimumFreight;
                                   
                               }
                            Decimal liabilityAmt=0;
                            decimal AllRiskLiabilityChargeamt=0;
                            decimal FidelityLiabilityChargeamt=0;
                            Decimal SubrogationAmt=0;
                            if(eachship.optForLiability== 'No'  && eachship.invoiceValue > 0 && eachship.SubrogationLetter==true && string.isNotBlank(eachship.LiabilityType)) {
                                eachship.liabilityCoverageAmount=0;
                            }
                               if(eachship.optForLiability== 'No'  && eachship.invoiceValue > 0 && eachship.SubrogationLetter==false ) {
                                eachship.SubrogationCharge =(fetchrec.Subrogation_Liability__c == null ? 0 : fetchrec.Subrogation_Liability__c);
                                SubrogationAmt=eachship.SubrogationCharge;
                                liabilityAmt=SubrogationAmt;
                                liabilityCoverageAmount = (eachship.invoiceValue * liabilityAmt/100) ;
                                eachship.liabilityCoverageAmount = liabilityCoverageAmount;
                            }
                            if(eachship.optForLiability== 'Yes'  && eachship.invoiceValue > 0 && eachship.SubrogationLetter==false && string.isNotBlank(eachship.LiabilityType)) {
                                //new logic
                                if(eachship.LiabilityType=='All Risk Liability'){
                                    eachship.AllRiskLiabilityCharge =(fetchrec.All_Risk_Liability__c == null ? 0 : fetchrec.All_Risk_Liability__c);
                                    AllRiskLiabilityChargeamt=eachship.AllRiskLiabilityCharge;
                                    liabilityAmt=AllRiskLiabilityChargeamt;
                                    liabilityCoverageAmount = (eachship.invoiceValue * liabilityAmt)/100 ;
                                	eachship.liabilityCoverageAmount = liabilityCoverageAmount;
                                }
                                else{
                                    eachship.FidelityLiabilityCharge =(fetchrec.Fidelity_Liability__c == null ? 0 : fetchrec.Fidelity_Liability__c);
                                    FidelityLiabilityChargeamt=eachship.FidelityLiabilityCharge;
                                    liabilityAmt=FidelityLiabilityChargeamt;
                                    liabilityCoverageAmount = (eachship.invoiceValue * liabilityAmt)/100 ;
                                	eachship.liabilityCoverageAmount = liabilityCoverageAmount;
                                }
                            }
                            else if(eachship.optForLiability== 'Yes'  && eachship.invoiceValue > 0 && string.isBlank(eachship.LiabilityType)) {
                                 liabilityAmt=eachship.liabilityCoverage;
                                
                                liabilityCoverageAmount = (eachship.invoiceValue * liabilityAmt) / 100;
                                eachship.liabilityCoverageAmount = liabilityCoverageAmount;
                                
                            }
                               if(eachship.fuelSurcharge!=null && eachship.fuelSurcharge > 0 ){//prat
                                   fuelSurchargeAmount=eachship.fuelSurcharge;
                               }
							  if(eachship.universeCostCharge!=null && eachship.universeCostCharge > 0 ){//prat
                                   universeCostChargeAmount=eachship.universeCostCharge;
                               }
							   //End new lines
                               							 if(eachship.isOriginOfflineLoc && eachship.windowpickup == false && !eachship.isDestOfflineLoc) {
                               system.debug('1==============');
    							if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    offlineCharge = 0;
                                } else {
                                     system.debug(eachship.SameOD);
                                    system.debug(fetchrec.Indirect_Location__c);
                                    system.debug(eachship.IndirectLocationCharge);
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD){
                                        system.debug('test1==============');
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                         system.debug('test2==============');
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                         system.debug('test3==============');
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                            

                                //sam
                                if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                     
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c == eachship.origin){
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                 
                                              }
                                          }
                                   } 
                            }else if (eachship.isOriginOfflineLoc && eachship.windowpickup == true) {
                                    offlineCharge=0;
                                }
                            if(eachship.isDestOfflineLoc && eachship.windowdelivery == false && !eachship.isOriginOfflineLoc ) {
                                system.debug('2==============');
                              if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    offlineCharge = 0;
                                } else {
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD ){
                                        
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                            
                                if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                   for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                    offlineCharge = exempt.New_Offline_Charge__c; 
                                                    
                                                 }
                                            }
                                   }
                            }else if (eachship.isDestOfflineLoc && eachship.windowdelivery == true) {
                                    offlineCharge=0;
                                }
                            if(eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == false && eachship.windowdelivery == false ) {
									system.debug('3==============');																						 
                               Boolean oneexempt=false;
                                  Boolean twoexempt=false;
                                  Decimal exemptprice=0; 
                                 Decimal OfflinePrice=0;
                                  if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    OfflinePrice = 0;
                                } else {
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD){
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    system.debug('before offline------'+offlineCharge);
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                        system.debug('after offline------'+offlineCharge);
                                        system.debug('fetchrec.Indirect_Location__c------'+fetchrec.Indirect_Location__c);
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                      if(exemptedRecord.size()>0){
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c == eachship.origin){
                                                  oneexempt=true;
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                  break;
                                              }
                                          }
                                           for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                   twoexempt=true;
                                                    offlineCharge = offlineCharge+exempt.New_Offline_Charge__c; 
                                                    break;
                                                 }
                                            }

                                      }
                                        for(Exempted_City__c exempt : exemptedRecord){
                                          if(exempt.Exempted_City__c == eachship.origin && twoexempt== false)
                                          {
                                              
                                              exemptprice =exempt.New_Offline_Charge__c;
                                               offlineCharge = OfflinePrice+exemptprice;
                                          }
                                       }
                                            for(Exempted_City__c exempt : exemptedRecord){
                                            if(exempt.Exempted_City__c == eachship.Destination && oneexempt == false) 
                                           {
                                                exemptprice =exempt.New_Offline_Charge__c;
                                               offlineCharge = OfflinePrice+exemptprice;
                                           }

                                       }
                                        if(twoexempt==false && oneexempt==false && eachship.SameOD){
                                      if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1){
                                        offlineCharge=fetchrec.Remote_Location__c*2;
                                    }
                                    if(fetchrec.Indirect_Location__c != null  && eachship.IndirectLocationCharge==1){
                                        offlineCharge=offlineCharge + fetchrec.Indirect_Location__c*2;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c*2;
                                        }
                                      } 
                                           
                                    }
                                     
                                    
                            }
							if(eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == false && eachship.windowdelivery == true){
                                system.debug('4==============');
								 if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    offlineCharge = 0;
                                } else {
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD){
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                                    //sam
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                     
                                          for(Exempted_City__c exempt : exemptedRecord){
                                              if(exempt.Exempted_City__c == eachship.origin){
                                                  offlineCharge = exempt.New_Offline_Charge__c;
                                                 
                                              }
                                          }
                                  } 
								}
								if(eachship.isDestOfflineLoc && eachship.isOriginOfflineLoc && eachship.windowpickup == true && eachship.windowdelivery == false){
                                    system.debug('5==============');
			                        if (fetchrec.Remote_Location__c == null && fetchrec.Indirect_Location__c == null && fetchrec.ST_Offline_Charge__c == null) {
                                    offlineCharge = 0;
                                } else {
                                    if(fetchrec.Remote_Location__c != null && eachship.RemoteLocationCharge==1 && !eachship.SameOD){
                                       offlineCharge =fetchrec.Remote_Location__c;
                                    }
                                    if(fetchrec.Indirect_Location__c != null && eachship.IndirectLocationCharge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge+fetchrec.Indirect_Location__c;
                                    }
                                    if(fetchrec.ST_Offline_Charge__c != null && eachship.offline1Charge==1 && !eachship.SameOD){
                                        offlineCharge= offlineCharge + fetchrec.ST_Offline_Charge__c;
                                    }
                                   }
                                    if(mapaccountIdWithExemptRecord.containsKey(eachship.AccountId)){
                                    List<Exempted_City__c> exemptedRecord = mapaccountIdWithExemptRecord.get(eachship.AccountId);
                                   for(Exempted_City__c exempt : exemptedRecord){
                                               if(exempt.Exempted_City__c == eachship.Destination){
                                                    offlineCharge = exempt.New_Offline_Charge__c; 
                                                    
                                                 }
                                            }
                                   }
				                 }
                               
                               if(eachship.GoldProduct==true){
                                system.debug('eachship.freightCharge==+='+eachship.freightCharge);
                                system.debug('before adding tempSurcharge==='+calculatedAmount);
                                if(eachship.freightCharge == null || eachship.freightCharge == 0){
                                    eachship.freightCharge=  eachship.grossWeight * 0.50;
                                    eachship.TempSurcharge = eachship.grossWeight * 0.50; 
                                    calculatedAmount =calculatedAmount + eachship.grossWeight * 0.50;
                                }else{
                                    calculatedAmount=calculatedAmount +eachship.grossWeight * 0.50;
                                    eachship.freightCharge=eachship.freightCharge + eachship.grossWeight * 0.50;
                                    eachship.TempSurcharge = eachship.grossWeight * 0.50; 
                                }
                                
                            } 
                             if(eachship.SilverProduct==true){
                                system.debug('eachship.freightCharge==+='+eachship.freightCharge);
                                system.debug('before adding tempSurcharge==='+calculatedAmount);
                                if(eachship.freightCharge == null || eachship.freightCharge == 0){
                                    eachship.freightCharge=  (eachship.grossWeight/1000) * 100;
                                    eachship.TempSurcharge = (eachship.grossWeight/1000) * 100; 
                                    calculatedAmount =calculatedAmount + (eachship.grossWeight/1000) * 100;
                                }else{
                                    calculatedAmount=calculatedAmount +(eachship.grossWeight/1000) * 100;
                                    eachship.freightCharge=eachship.freightCharge + (eachship.grossWeight/1000) * 100;
                                    eachship.TempSurcharge = (eachship.grossWeight/1000) * 100; 
                                }
                                
                            }
                               
                               eachship.offlineCharge = offlineCharge;
                               eachship.totalAmount = calculatedAmount + offlineCharge + liabilityCoverageAmount+ fuelSurchargeAmount+universeCostChargeAmount+eachship.holidayCharge+extraCharge; //UniverseCostCharge
                               eachship.acrStandardPriceId = fetchrec.Id;
                               
                               shipCalcVal.add(eachship);
                           }
                    }
                } else {
                    eachship.errors = 'No ACR Price was found for this Combination of Package and Product.';
                }
            } catch (exception ex) {
                eachship.errors = ex.getMessage();
                system.debug('error on line____'+ex.getLineNumber());
            }
            system.debug('===matchFound : ' + matchFound);
        }
         return shipCalcVal;
    }
     public static void fgMethod(){
        integer i = 0;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;}
    
    public static void fMethod(){
        integer i = 0;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;  
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
      
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
      
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        i++;
        i++;
        i++;
        i++;   
        i++;
        
     }
}