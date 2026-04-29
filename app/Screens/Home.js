import {View,Text,TouchableOpacity ,Image, Button} from 'react-native'

import BottomTab from './MainTab';
const Home = () =>{
    return(
        <View style={{ backgroundColor:"#315385"}}> 
              { /*Main card */}
            <View style={{ flexDirection: "row", justifyContent: "space-between",backgroundColor:"#dfe1e4", margin:"15px",paddingBottom:"5px",paddingTop:"10px",borderRadius:"4%",paddingLeft:"10px"}}>
                <Text style={{justifyContent:"screenLeft"}}><br></br><br></br>"Find creative design Plan your Budget
                and grow your Property Business easily"</Text>
                <View style={{ flexDirection: "col", justifyContent: "space-between",width:"50%"}}>
                <Image style={{width:"155px",height:"110px"}}
                source={(require('../../assets/images/banner.png'))}/>
                <TouchableOpacity
                        onPress={() => navigation.navigate('Login')}
                        style={{display:"flex",justifyContent:"center", alignItems: "right",padding:"5%", backgroundColor:"#e2a242", width: "70%",borderRadius:"10%",height:"25px"}}
                    >
                        <Text style={{textAlign: "center",color:"white",fontSize:"15px"}}>
                        Login
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
            { /*card 1 row*/} 
            <View style={{ flexDirection: "row", justifyContent: "space-between"}}>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%",borderRadius:"5%",marginLeft:"20px",marginRight:"5px",paddingLeft:"10px"}}>
                <Text style={{paddingTop:"4px"}}> 2D Architecture</Text><br></br>
                <Image style={{width:"80%",height:"60%"}}
                source={(require('../../assets/images/2D.png'))}/><br></br>
                </View>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%", borderRadius:"5%",marginLeft:"5px",marginRight:"20px",padding:"10px"}}>
                <Text>Budget Estimated </Text>
                 <Image style={{width:"100%",height:"90%"}}
                source={(require('../../assets/images/budget.png'))}/><br></br><br></br><br></br><br></br>
                </View>
            </View><br></br>
           { /*card 2 row*/}
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%", borderRadius:"5%",marginLeft:"20px",marginRight:"5px",padding:"5px"}}>
                <Text>3D Exterior Design</Text>
                 <Image style={{width:"70%",height:"80%"}}
                source={(require('../../assets/images/3D exterior.png'))}/><br></br>
                </View>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%", borderRadius:"5%",marginLeft:"5px",marginRight:"20px",padding:"5px"}}>
                <Text>3D Interior Design </Text>
                <Image style={{width:"70%",height:"80%"}}
                source={(require('../../assets/images/3D interior.png'))}/>
                <br></br><br></br>
                <br></br><br></br><br></br>
                </View>
            </View><br></br><br></br>
        
          
        </View>
    )
}

export default Home;

