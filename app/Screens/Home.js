import {View,Text,TouchableOpacity ,Image, Button} from 'react-native'
//import { CgProfile } from "react-icons/cg";
import BottomTab from './BottomTab';
const Home = () =>{
    return(
        <View style={{ backgroundColor:"#315385"}}> 
              { /*Main card */}
            <View style={{ flexDirection: "row", justifyContent: "space-between",backgroundColor:"#dfe1e4", margin:"15px",paddingBlock:"15px",borderRadius:"4%",paddingLeft:"10px"}}>
                <Text style={{justifyContent:"screenLeft"}}>"Find creative design<br></br>Plan your Budget<br></br>
                and grow your <br></br>Property Business<br></br> easily"</Text>
                <Button style={{backgroundColor:"#e2a242",width:"60px",height:"30px",borderRadius:"8%",paddingRight:"10px"}}>
                    <Text style={{color:"white",fontSize:"20px"}}>Login</Text>
                </Button>
            </View>
            { /*card 1 row*/}
            <View style={{ flexDirection: "row", justifyContent: "space-between"}}>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%", borderRadius:"5%",marginLeft:"15px",marginRight:"5px",paddingLeft:"10px"}}>
                <Text>2D Architecture</Text><br></br><br></br>
                </View>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%", borderRadius:"5%",marginLeft:"5px",marginRight:"15px",paddingLeft:"10px"}}>
                <Text>Budget Estimated </Text><br></br><br></br>
                </View>
            </View><br></br>
           { /*card 2 row*/}
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%", borderRadius:"5%",marginLeft:"15px",marginRight:"5px",paddingLeft:"10px"}}>
                <Text>3D Exterior Design</Text><br></br><br></br>
                </View>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%", borderRadius:"5%",marginLeft:"5px",marginRight:"15px",paddingLeft:"10px"}}>
                <Text>3D Interior Design </Text><br></br><br></br>
                </View>
            </View><br></br>
            { /*card 3 row*/}
             <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%",borderRadius:"10%",marginLeft:"15px",marginRight:"5px",paddingLeft:"10px"}}>
                <Text>Contractor</Text><br></br><br></br>
                </View>
                <View style={{ backgroundColor:"#dfe1e4",  width: "40%", borderRadius:"10%",marginLeft:"5px",marginRight:"15px",paddingLeft:"10px"}}>
                <Text>Architect </Text><br></br><br></br>
                </View>
            </View><br></br><br></br><br></br><br></br>
        </View>
    )
}

export default Home;

